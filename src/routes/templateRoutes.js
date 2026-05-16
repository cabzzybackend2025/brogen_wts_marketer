const express = require("express");
const {
    create,
    getAll,
    getOne,
    remove
} = require("../controllers/templateController");
const { auth } = require("../utils/middleware.js");

const router = express.Router();

router.use(auth());

router.post("/create", create);
router.get("/all", getAll);
router.get("/:id", getOne);
router.delete("/:id", remove);

module.exports = router;