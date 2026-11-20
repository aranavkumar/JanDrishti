import { draftEndpoint } from "../server/draft.mjs";
import categories from "../src/categories.json" with { type: "json" };

export default draftEndpoint(process.env, categories);
