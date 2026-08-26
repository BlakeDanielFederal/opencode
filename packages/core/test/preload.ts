import path from "path"

process.env.FREECODE_DB = ":memory:"
process.env.FREECODE_MODELS_PATH = path.join(import.meta.dir, "plugin", "fixtures", "models-dev.json")
process.env.FREECODE_DISABLE_MODELS_FETCH = "true"
