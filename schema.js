const Joi = require("joi");const {amenityOptions,ruleOptions}=require("./utils/propertyFeatures");

module.exports.listingSchema = Joi.object({
    title: Joi.string().required().messages({
        "string.empty": "Title is required."
    }),
    description: Joi.string().required().messages({
        "string.empty": "Description is required."
    }),
    category: Joi.string().valid("beach", "mountain", "city", "heritage", "adventure", "forest").empty(""),
    image: Joi.string().messages({
        "string.empty": "Image URL is required.",
    }),
    amenities: Joi.array().items(Joi.string().valid(...amenityOptions.map(o=>o.key))).single().max(12), houseRules: Joi.array().items(Joi.string().valid(...ruleOptions.map(o=>o.key))).single().max(6),
    price: Joi.number().positive().required().messages({
        "number.base": "Price must be a number.",
        "number.positive": "Price must be greater than zero."
    }),
    location: Joi.string().required().messages({
        "string.empty": "Location is required."
    }),
    country: Joi.string().required().messages({
        "string.empty": "Country is required."
    })
});

// Reviews Validation
module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().required().min(1).max(5),
        comment: Joi.string().required(),
    }).required(),
});

