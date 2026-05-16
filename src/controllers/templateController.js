const {
    createTemplate,
    getAllTemplates,
    getTemplateById,
    deleteTemplate
} = require("../services/templateService");
const apiResponse = require("../utils/api.response.js");

// CREATE
exports.create = async (req, res) => {
    try {
        const { title, message, image } = req.body;

        if (!title || !message) {
            return apiResponse.BAD_REQUEST({ res, message: "Title & message required" });
        }

        const result = await createTemplate({ title, message, image });

        return apiResponse.OK({ res, message: "Template created", data: result });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

// GET ALL
exports.getAll = async (req, res) => {
    try {
        const result = await getAllTemplates();
        return apiResponse.OK({ res, message: "Success", data: result });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

// GET ONE
exports.getOne = async (req, res) => {
    try {
        const result = await getTemplateById(req.params.id);
        return apiResponse.OK({ res, message: "Success", data: result });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

// DELETE
exports.remove = async (req, res) => {
    try {
        const result = await deleteTemplate(req.params.id);
        return apiResponse.OK({ res, message: "Deleted successfully", data: result });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};