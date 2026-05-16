const Template = require("../models/template.model");

// CREATE TEMPLATE
exports.createTemplate = async (data) => {
    const template = new Template(data);
    await template.save();

    return {
        success: true,
        data: template
    };
};

// GET ALL
exports.getAllTemplates = async () => {
    const templates = await Template.find().sort({ createdAt: -1 });

    return {
        success: true,
        data: templates
    };
};

// GET SINGLE
exports.getTemplateById = async (id) => {
    const template = await Template.findById(id);

    if (!template) {
        return { success: false, error: "Template not found" };
    }

    return {
        success: true,
        data: template
    };
};

// DELETE
exports.deleteTemplate = async (id) => {
    await Template.findByIdAndDelete(id);

    return {
        success: true,
        message: "Deleted successfully"
    };
};