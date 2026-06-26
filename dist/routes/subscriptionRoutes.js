"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const subscriptionController_1 = require("../controllers/subscriptionController");
const router = express_1.default.Router();
// Webhook receives raw body from index.ts configuration
router.post('/webhook', subscriptionController_1.handleWebhook);
// Protected routes
router.post('/create-checkout', auth_1.authenticateUser, subscriptionController_1.createCheckoutSession);
router.post('/portal', auth_1.authenticateUser, subscriptionController_1.createPortalSession);
router.get('/status', auth_1.authenticateUser, subscriptionController_1.getSubscriptionStatus);
exports.default = router;
