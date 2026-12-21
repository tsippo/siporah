// The site texts as the site sees them: the editable files laid over the map
// of every text slot, so a field the author emptied is "" instead of missing.
import rawNl from "@/app/[lang]/dictionaries/nl.json";
import rawEn from "@/app/[lang]/dictionaries/en.json";
import { fillTexts } from "@/app/[lang]/dictionaries";
import shape from "@/lib/text-shape.json";

export { rawNl, rawEn };
export const nl = fillTexts(shape, rawNl);
export const en = fillTexts(shape, rawEn);
