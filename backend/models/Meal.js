const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
    day: {
        type: String,
        required: true,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    mealType: {
        type: String,
        required: true,
        enum: ['breakfast', 'snacks', 'lunch', 'dinner']
    },
    items: [{
        type: String,
        required: true
    }],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Index for efficient queries
mealSchema.index({ day: 1, mealType: 1 });

// Static method to get meal plan for a week
mealSchema.statics.getWeeklyMealPlan = async function() {
    try {
        const meals = await this.find({})
            .populate('createdBy', 'firstName lastName')
            .populate('updatedBy', 'firstName lastName')
            .sort({ day: 1, mealType: 1 });

        // Organize meals by day and meal type
        const mealPlan = {
            monday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            tuesday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            wednesday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            thursday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            friday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            saturday: { breakfast: [], snacks: [], lunch: [], dinner: [] },
            sunday: { breakfast: [], snacks: [], lunch: [], dinner: [] }
        };

        meals.forEach(meal => {
            if (mealPlan[meal.day] && mealPlan[meal.day][meal.mealType]) {
                mealPlan[meal.day][meal.mealType] = meal.items;
            }
        });

        return mealPlan;
    } catch (error) {
        throw new Error(`Error fetching meal plan: ${error.message}`);
    }
};

// Static method to save meal plan
mealSchema.statics.saveMealPlan = async function(mealData, userId) {
    try {
        const operations = [];

        // Clear existing meals
        await this.deleteMany({});

        // Insert new meals
        Object.keys(mealData).forEach(day => {
            Object.keys(mealData[day]).forEach(mealType => {
                if (mealData[day][mealType].length > 0) {
                    operations.push({
                        insertOne: {
                            document: {
                                day,
                                mealType,
                                items: mealData[day][mealType],
                                createdBy: userId,
                                updatedBy: userId
                            }
                        }
                    });
                }
            });
        });

        if (operations.length > 0) {
            await this.bulkWrite(operations);
        }

        return { success: true, message: 'Meal plan saved successfully' };
    } catch (error) {
        throw new Error(`Error saving meal plan: ${error.message}`);
    }
};

// Instance method to update meal items
mealSchema.methods.updateItems = async function(newItems, userId) {
    try {
        this.items = newItems;
        this.updatedBy = userId;
        await this.save();
        return this;
    } catch (error) {
        throw new Error(`Error updating meal items: ${error.message}`);
    }
};

module.exports = mongoose.model('Meal', mealSchema);
