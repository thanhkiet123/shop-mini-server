export const validate = (schema, source = "body") => (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
        return res.status(400).json({
            message: "Dữ liệu không hợp lệ",
            errors: result.error.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message,
            })),
        });
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
};