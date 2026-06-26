"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = require("./middleware/auth");
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL
].filter(Boolean);
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true
}));
// Webhook endpoint must receive raw body for signature verification
// Apply raw body parser BEFORE json parser
const subscriptionRoutes_1 = __importDefault(require("./routes/subscriptionRoutes"));
app.use('/api/subscriptions/webhook', express_1.default.raw({ type: 'application/json' }), subscriptionRoutes_1.default);
// Apply JSON parser for all other routes
app.use(express_1.default.json());
app.get('/', (req, res) => {
    res.send('UrbanReat Backend is running');
});
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});
// Subscription routes (other than webhook)
// Subscription routes (other than webhook)
app.use('/api/subscriptions', subscriptionRoutes_1.default);
// Public Property routes
const propertyRoutes_1 = __importDefault(require("./routes/propertyRoutes"));
app.use('/api/properties', propertyRoutes_1.default);
// Admin routes
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
app.use('/api/admin', adminRoutes_1.default);
app.get('/api/protected', auth_1.authenticateUser, (req, res) => {
    res.json({ message: 'This is a protected route', user: req.user });
});
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log('Backend initialized');
    console.log('Ready for connections');
    console.log('Server is active');
    console.log('Sub-admin support enabled');
});
