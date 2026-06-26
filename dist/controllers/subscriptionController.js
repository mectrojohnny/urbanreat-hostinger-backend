"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWebhook = exports.getSubscriptionStatus = exports.createPortalSession = exports.createCheckoutSession = void 0;
const stripe_config_1 = require("../config/stripe.config");
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '');
// Map plan IDs to Stripe Price IDs (You would typically fetch these from DB or config)
// For now, we'll use placeholders or fetch from DB if implemented
const getPriceId = async (planId, cycle) => {
    const { data, error } = await supabase
        .from('subscription_plans')
        .select(cycle === 'monthly' ? 'stripe_price_id_monthly' : 'stripe_price_id_annual')
        .eq('id', planId)
        .single();
    if (error || !data)
        return null;
    // Type assertion to handle dynamic key access safely
    const planData = data;
    return cycle === 'monthly' ? planData.stripe_price_id_monthly : planData.stripe_price_id_annual;
};
const createCheckoutSession = async (req, res) => {
    try {
        const { planId, billingCycle } = req.body;
        const userId = req.user.id;
        const userEmail = req.user.email;
        if (!planId || !billingCycle) {
            res.status(400).json({ error: 'Missing planId or billingCycle' });
            return;
        }
        // Get Stripe Customer ID from profile
        let { data: profile } = await supabase
            .from('profiles')
            .select('stripe_customer_id')
            .eq('id', userId)
            .single();
        let customerId = profile?.stripe_customer_id;
        // Create customer if not exists
        if (!customerId) {
            const customer = await stripe_config_1.stripe.customers.create({
                email: userEmail,
                metadata: { userId }
            });
            customerId = customer.id;
            // Update profile
            await supabase
                .from('profiles')
                .update({ stripe_customer_id: customerId })
                .eq('id', userId);
        }
        const priceId = await getPriceId(planId, billingCycle);
        if (!priceId) {
            // Fallback for development if DB is empty
            // In production, this should error
            console.warn(`Price ID not found for ${planId} ${billingCycle}`);
            res.status(400).json({ error: 'Invalid plan configuration' });
            return;
        }
        const session = await stripe_config_1.stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/owner/subscription?success=true`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/owner/subscription?canceled=true`,
            metadata: {
                userId,
                planId,
                billingCycle
            }
        });
        res.json({ url: session.url });
    }
    catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createCheckoutSession = createCheckoutSession;
const createPortalSession = async (req, res) => {
    try {
        const userId = req.user.id;
        const { data: profile } = await supabase
            .from('profiles')
            .select('stripe_customer_id')
            .eq('id', userId)
            .single();
        if (!profile?.stripe_customer_id) {
            res.status(400).json({ error: 'No billing account found' });
            return;
        }
        const session = await stripe_config_1.stripe.billingPortal.sessions.create({
            customer: profile.stripe_customer_id,
            return_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/owner/subscription`,
        });
        res.json({ url: session.url });
    }
    catch (error) {
        console.error('Error creating portal session:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createPortalSession = createPortalSession;
const getSubscriptionStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        // Get subscription from DB
        const { data: subscription, error } = await supabase
            .from('subscriptions')
            .select(`
                *,
                subscription_plans (
                    name,
                    max_properties,
                    max_images_per_property
                )
            `)
            .eq('user_id', userId)
            .single();
        if (error && error.code !== 'PGRST116') { // PGRST116 is "Row not found"
            throw error;
        }
        // If no subscription, return free tier details
        if (!subscription) {
            const { data: freePlan } = await supabase
                .from('subscription_plans')
                .select('*')
                .eq('id', 'free')
                .single();
            res.json({
                plan_id: 'free',
                status: 'active',
                plan_name: freePlan?.name || 'Free',
                max_properties: freePlan?.max_properties || 1,
                max_images: freePlan?.max_images_per_property || 3
            });
            return;
        }
        const subData = subscription;
        res.json({
            ...subscription,
            plan_name: subData.subscription_plans?.name,
            max_properties: subData.subscription_plans?.max_properties,
            max_images: subData.subscription_plans?.max_images_per_property
        });
    }
    catch (error) {
        console.error('Error getting subscription status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getSubscriptionStatus = getSubscriptionStatus;
const handleWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event;
    try {
        if (!sig || !endpointSecret)
            throw new Error('Missing signature or secret');
        event = stripe_config_1.stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    }
    catch (err) {
        console.error(`Webhook Error: ${err.message}`);
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
    }
    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object;
                const userId = session.metadata?.userId;
                const planId = session.metadata?.planId;
                const billingCycle = session.metadata?.billingCycle;
                if (userId && planId) {
                    await supabase.from('subscriptions').upsert({
                        user_id: userId,
                        plan_id: planId,
                        stripe_subscription_id: session.subscription,
                        stripe_customer_id: session.customer,
                        status: 'active',
                        billing_cycle: billingCycle,
                        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // Approx, webhook update will fix
                    });
                    // Update profile verification if Basic+
                    if (planId !== 'free') {
                        await supabase.from('profiles').update({ is_verified: true, subscription_tier: planId }).eq('id', userId);
                    }
                }
                break;
            }
            case 'customer.subscription.updated': {
                const subscription = event.data.object;
                // Find user by stripe_customer_id
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('id')
                    .eq('stripe_customer_id', subscription.customer)
                    .single();
                if (profile) {
                    await supabase.from('subscriptions').update({
                        status: subscription.status,
                        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
                        cancel_at_period_end: subscription.cancel_at_period_end
                    }).eq('user_id', profile.id);
                }
                break;
            }
            case 'customer.subscription.deleted': {
                const subscription = event.data.object;
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('id')
                    .eq('stripe_customer_id', subscription.customer)
                    .single();
                if (profile) {
                    // Revert to free tier
                    await supabase.from('subscriptions').update({
                        plan_id: 'free',
                        status: 'canceled',
                        stripe_subscription_id: null
                    }).eq('user_id', profile.id);
                    await supabase.from('profiles').update({
                        is_verified: false,
                        subscription_tier: 'free'
                    }).eq('id', profile.id);
                }
                break;
            }
        }
        res.json({ received: true });
    }
    catch (err) {
        console.error('Error processing webhook:', err);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};
exports.handleWebhook = handleWebhook;
