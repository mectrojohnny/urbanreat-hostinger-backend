"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFeaturedProperties = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '');
const getFeaturedProperties = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('properties')
            .select(`
                id,
                title,
                city,
                state,
                daily_rate,
                type,
                size,
                property_images (
                    image_url
                ),
                profiles (
                    first_name,
                    last_name
                )
            `)
            .eq('is_featured', true)
            .eq('status', 'active')
            .limit(4);
        if (error)
            throw error;
        // Transform data to match frontend expectations if necessary
        // The frontend expects: img, title, location, price, size, type, rating, reviews
        // We might need to mock rating/reviews if they don't exist in DB yet
        const formattedData = data.map((p) => ({
            id: p.id,
            img: p.property_images && p.property_images.length > 0 ? p.property_images[0].image_url : '/placeholder.jpg',
            title: p.title,
            location: `${p.city}, ${p.state}`,
            price: `$${p.daily_rate}/day`, // Assuming daily rate
            size: `${p.size} sqft`,
            type: p.type,
            rating: 5.0, // Mocked
            reviews: 0, // Mocked
            is_featured: true
        }));
        res.json(formattedData);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getFeaturedProperties = getFeaturedProperties;
