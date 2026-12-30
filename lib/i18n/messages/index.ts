import type { Language } from "../languages";
import { en, type Messages } from "./en";
import { pt } from "./pt";
import { es } from "./es";
import { fr } from "./fr";
import { de } from "./de";
import { it } from "./it";
import { pl } from "./pl";
import { nl } from "./nl";
import { fi } from "./fi";
import { sv } from "./sv";
import { da } from "./da";
import { nb } from "./nb";

/** Import this only on the server, so that browsers download one language instead of all. */
export const MESSAGES: Record<Language, Messages> = { en, pt, es, fr, de, it, pl, nl, fi, sv, da, nb };
