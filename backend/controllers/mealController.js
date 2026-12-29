const Meal = require('../models/Meal');

// Helper function to clean item names
const cleanItemName = (item) => {
    return item
        .replace(/\n/g, '')           // Remove newlines
        .replace(/\r/g, '')           // Remove carriage returns
        .replace(/\s+/g, ' ')         // Normalize spaces
        .replace(/[×]/g, 'x')         // Replace × with x
        .replace(/[^\w\s-]/g, '')     // Remove special characters except word chars, spaces, and hyphens
        .trim();
};

// Get meal plan
const getMealPlan = async (req, res) => {
    try {

        const mealPlan = await Meal.getWeeklyMealPlan();

        res.json({
            success: true,
            data: mealPlan,
            message: 'Meal plan retrieved successfully'
        });
    } catch (error) {
        console.error('Error getting meal plan:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving meal plan',
            error: error.message
        });
    }
};

// Save meal plan
const saveMealPlan = async (req, res) => {
    try {
        const { mealData } = req.body;
        const userId = req.user.userId;

        if (!mealData) {
            return res.status(400).json({
                success: false,
                message: 'Meal data is required'
            });
        }

        // Validate meal data structure
        const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const validMealTypes = ['breakfast', 'snacks', 'lunch', 'dinner'];

        for (const day of Object.keys(mealData)) {
            if (!validDays.includes(day)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid day: ${day}`
                });
            }

            for (const mealType of Object.keys(mealData[day])) {
                if (!validMealTypes.includes(mealType)) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid meal type: ${mealType}`
                    });
                }

                if (!Array.isArray(mealData[day][mealType])) {
                    return res.status(400).json({
                        success: false,
                        message: `Meal items for ${day} ${mealType} must be an array`
                    });
                }
            }
        }

        const result = await Meal.saveMealPlan(mealData, userId);

        res.json({
            success: true,
            data: result,
            message: 'Meal plan saved successfully'
        });
    } catch (error) {
        console.error('Error saving meal plan:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving meal plan',
            error: error.message
        });
    }
};

// Get meal for specific day and meal type
const getMeal = async (req, res) => {
    try {
        const { day, mealType } = req.params;

        const meal = await Meal.findOne({ day, mealType })
            .populate('createdBy', 'firstName lastName')
            .populate('updatedBy', 'firstName lastName');

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: 'Meal not found'
            });
        }

        res.json({
            success: true,
            data: meal,
            message: 'Meal retrieved successfully'
        });
    } catch (error) {
        console.error('Error getting meal:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving meal',
            error: error.message
        });
    }
};

// Update specific meal
const updateMeal = async (req, res) => {
    try {
        const { day, mealType } = req.params;
        const { items } = req.body;
        const userId = req.user.userId;

        if (!items || !Array.isArray(items)) {
            return res.status(400).json({
                success: false,
                message: 'Items must be provided as an array'
            });
        }

        let meal = await Meal.findOne({ day, mealType });

        if (!meal) {
            // Create new meal if it doesn't exist
            meal = new Meal({
                day,
                mealType,
                items,
                createdBy: userId,
                updatedBy: userId
            });
        } else {
            // Update existing meal
            meal = await meal.updateItems(items, userId);
        }

        await meal.save();

        res.json({
            success: true,
            data: meal,
            message: 'Meal updated successfully'
        });
    } catch (error) {
        console.error('Error updating meal:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating meal',
            error: error.message
        });
    }
};

// Delete specific meal
const deleteMeal = async (req, res) => {
    try {
        const { day, mealType } = req.params;

        const meal = await Meal.findOneAndDelete({ day, mealType });

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: 'Meal not found'
            });
        }

        res.json({
            success: true,
            message: 'Meal deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting meal:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting meal',
            error: error.message
        });
    }
};

// Delete specific meal item
const deleteMealItem = async (req, res) => {
    try {
        const { day, mealType, item } = req.params;
        const userId = req.user.userId;

        const meal = await Meal.findOne({ day, mealType });

        if (!meal) {

            return res.json({
                success: true,
                message: 'Item already deleted (meal not found)'
            });
        }

        // Clean the item name and try to find it using the same logic as frontend
        const decodedItem = decodeURIComponent(item);
        const cleanItem = cleanItemName(decodedItem);

        // Try to find the item with exact match first, then with cleaned version
        let itemIndex = meal.items.indexOf(decodedItem);
        if (itemIndex === -1) {
            itemIndex = meal.items.findIndex(mealItem => {
                return cleanItemName(mealItem) === cleanItem;
            });
        }

        if (itemIndex === -1) {

            return res.status(404).json({
                success: false,
                message: 'Item not found in meal'
            });
        }

        meal.items.splice(itemIndex, 1);
        meal.updatedBy = userId;
        meal.updatedAt = new Date();

        await meal.save();

        res.json({
            success: true,
            data: meal,
            message: 'Meal item deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting meal item:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting meal item',
            error: error.message
        });
    }
};

// Get today's meal summary
const getTodayMealSummary = async (req, res) => {
    try {
        const today = new Date();
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const todayDayName = dayNames[today.getDay()];

        // Get all meals for today
        const todayMeals = await Meal.find({ day: todayDayName })
            .populate('createdBy', 'firstName lastName')
            .populate('updatedBy', 'firstName lastName')
            .sort({ mealType: 1 });

        // Organize meals by type
        const mealSummary = {
            day: todayDayName,
            date: today.toISOString().split('T')[0], // YYYY-MM-DD format
            breakfast: [],
            snacks: [],
            lunch: [],
            dinner: []
        };

        todayMeals.forEach(meal => {
            if (mealSummary[meal.mealType]) {
                mealSummary[meal.mealType] = meal.items;
            }
        });

        // Calculate total items
        const totalItems = Object.values(mealSummary)
            .filter(value => Array.isArray(value))
            .reduce((total, items) => total + items.length, 0);

        res.json({
            success: true,
            data: {
                ...mealSummary,
                totalItems,
                hasMeals: totalItems > 0
            },
            message: 'Today\'s meal summary retrieved successfully'
        });
    } catch (error) {
        console.error('Error getting today\'s meal summary:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving today\'s meal summary',
            error: error.message
        });
    }
};

// Get meal statistics
const getMealStats = async (req, res) => {
    try {
        const totalMeals = await Meal.countDocuments();
        const mealsByDay = await Meal.aggregate([
            {
                $group: {
                    _id: '$day',
                    count: { $sum: 1 }
                }
            }
        ]);
        const mealsByType = await Meal.aggregate([
            {
                $group: {
                    _id: '$mealType',
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                totalMeals,
                mealsByDay,
                mealsByType
            },
            message: 'Meal statistics retrieved successfully'
        });
    } catch (error) {
        console.error('Error getting meal stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving meal statistics',
            error: error.message
        });
    }
};

module.exports = {
    getMealPlan,
    saveMealPlan,
    getMeal,
    updateMeal,
    deleteMeal,
    deleteMealItem,
    getMealStats,
    getTodayMealSummary
};
