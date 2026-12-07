const AGE_NAMES_FR = ["", "Âge sombre", "Âge féodal", "Âge des châteaux", "Âge impérial"];
const AGE_NAMES_EN = ["", "Dark Age", "Feudal Age", "Castle Age", "Imperial Age"];
/** "Âge féodal" / "Feudal Age", from the age number (1 to 4). Light module: safe to import from client components. */
export const ageName = (age: number, lang: "fr" | "en" = "fr") => (lang === "en" ? AGE_NAMES_EN : AGE_NAMES_FR)[age] ?? "";
