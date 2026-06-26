"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const stripe_1 = __importDefault(require("stripe"));
const supabase_js_1 = require("@supabase/supabase-js");
const path_1 = __importDefault(require("path"));
// Load environment variables
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY, {
// apiVersion: '2025-01-27.acacia', // Removed to avoid type errors
});
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const plans = [
    {
        id: 'basic',
        name: 'Basic Plan',
        description: 'Perfect for small property owners',
        price_monthly: 2900, // $29.00
        price_annual: 29000, // $290.00
        features: ['Up to 50 properties', '5 images per property', 'Basic analytics', 'Verification badge'],
    },
    {
        id: 'professional',
        name: 'Professional Plan',
        description: 'For serious real estate businesses',
        price_monthly: 7900, // $79.00
        price_annual: 79000, // $790.00
        features: ['Unlimited properties', 'Unlimited images', 'Advanced analytics', 'Priority support'],
    }
];
async function seedStripe() {
    console.log('Starting Stripe seeding...');
    for (const plan of plans) {
        try {
            console.log(`Processing ${plan.name}...`);
            // 1. Create Product
            const product = await stripe.products.create({
                name: plan.name,
                description: plan.description,
                metadata: {
                    plan_id: plan.id
                }
            });
            console.log(`Created product: ${product.id}`);
            // 2. Create Monthly Price
            const monthlyPrice = await stripe.prices.create({
                product: product.id,
                unit_amount: plan.price_monthly,
                currency: 'usd',
                recurring: { interval: 'month' },
                metadata: {
                    plan_id: plan.id,
                    interval: 'month'
                }
            });
            console.log(`Created monthly price: ${monthlyPrice.id}`);
            // 3. Create Annual Price
            const annualPrice = await stripe.prices.create({
                product: product.id,
                unit_amount: plan.price_annual,
                currency: 'usd',
                recurring: { interval: 'year' },
                metadata: {
                    plan_id: plan.id,
                    interval: 'year'
                }
            });
            console.log(`Created annual price: ${annualPrice.id}`);
            // 4. Update Database
            const { error } = await supabase
                .from('subscription_plans')
                .update({
                stripe_product_id: product.id,
                stripe_price_id_monthly: monthlyPrice.id,
                stripe_price_id_annual: annualPrice.id
            })
                .eq('id', plan.id);
            if (error) {
                console.error(`Error updating database for ${plan.name}:`, error);
            }
            else {
                console.log(`Database updated for ${plan.name}`);
            }
        }
        catch (error) {
            console.error(`Error processing ${plan.name}:`, error);
        }
    }
    console.log('Stripe seeding completed!');
}
seedStripe();
