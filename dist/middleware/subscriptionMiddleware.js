"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkImageLimit = exports.checkPropertyLimit = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '');
const checkPropertyLimit = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { data: canAdd, error } = await supabase.rpc('check_property_limit', {
            user_uuid: userId
        });
        if (error)
            throw error;
        if (!canAdd) {
            res.status(403).json({
                error: 'Property limit reached',
                code: 'LIMIT_REACHED',
                message: 'You have reached the maximum number of properties for your current plan. Please upgrade to add more.'
            });
            return;
        }
        next();
    }
    catch (error) {
        console.error('Error checking property limit:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.checkPropertyLimit = checkPropertyLimit;
const checkImageLimit = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const propertyId = req.params.id || req.body.propertyId;
        if (!propertyId) {
            // If no property ID (e.g. new property), we can't check specific property limit yet
            // But usually images are uploaded after property creation or during
            // If this is a direct upload endpoint, we need property context
            next();
            return;
        }
        const { data: canAdd, error } = await supabase.rpc('check_image_limit', {
            property_uuid: propertyId,
            user_uuid: userId
        });
        if (error)
            throw error;
        if (!canAdd) {
            res.status(403).json({
                error: 'Image limit reached',
                code: 'LIMIT_REACHED',
                message: 'You have reached the maximum number of images for this property. Please upgrade to add more.'
            });
            return;
        }
        next();
    }
    catch (error) {
        console.error('Error checking image limit:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.checkImageLimit = checkImageLimit;
