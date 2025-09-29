const Joi = require("joi");

exports.signUpValidator = async (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .min(3)
      .max(30)
      .pattern(new RegExp("^[A-Za-z]+$"))
      .required()
      .messages({
        "any.required": "Fullname is required.",
        "string.empty": "Fullname cannot be empty.",
        "string.min": "Fullname should be at least 3 characters",
        "string.max": "Fullname  should not be more than 30 characters long.",
        "string.pattern.base":
          "Fullname can only contain letters without spaces",
      }),
    email: Joi.string().email().required().messages({
      "any.required": "Email is required",
      "string.empty": "Email cannot be empty.",
      "string.email": "Invalid email format",
    }),
    password: Joi.string()
      .pattern(
        new RegExp(
          "^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$"
        )
      )
      .required()
      .messages({
        "any.required": "Password is required",
        "string.empty": "Password cannot be empty.",
        "string.pattern.base":
          "Password must be at least 8 characters long, contain at least one uppercase, lowercase, digits and a special character[#?!@$%^&*-]",
      }),
  });
  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
    });
  }
  next();
};

exports.loginValidator = async (req, res, next) => {
    const schema = Joi.object({
      email: Joi.string().email().required().messages({
        "any.required": "Email is required",
        "string.empty": "Email cannot be empty.",
        "string.email": "Invalid email format",
      }),
      password: Joi.string()
      .required()
      .messages({
        "any.required": "Password is required",
        "string.empty": "Password cannot be empty.",
    })
})
    const { error } = schema.validate(req.body)
    if (error) {
        return res.status(400).json({
          message: error.details[0].message,
        });
    }

}