const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
router.use(authMiddleware);
router.use((req,res,next) => ['GET','HEAD'].includes(req.method) ? next() : adminMiddleware(req,res,next));

// Get today's meal summary (must be BEFORE parameterized routes)
router.get('/today', mealController.getTodayMealSummary);

// Get meal statistics (must be BEFORE parameterized routes)
router.get('/stats/overview', mealController.getMealStats);

// Get meal plan
router.get('/', mealController.getMealPlan);

// Save meal plan
router.post('/', mealController.saveMealPlan);

// Get specific meal
router.get('/:day/:mealType', mealController.getMeal);

// Update specific meal
router.put('/:day/:mealType', mealController.updateMeal);

// Delete specific meal
router.delete('/:day/:mealType', mealController.deleteMeal);

// Delete specific meal item
router.delete('/:day/:mealType/:item', mealController.deleteMealItem);

module.exports = router;
