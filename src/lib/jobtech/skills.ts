// shortcut: hand-written tech words only, non-tech ads show no skills; switch to the JobTech Enrichments API for all job types.

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
// Custom edges instead of \b, so C#, C++ and .NET match, and Java does not match inside JavaScript.
const t = (...terms: string[]) => new RegExp(`(?<![\\w#+.])(?:${terms.map(esc).join("|")})(?![\\w#+])`, "i");

// Case-sensitive patterns are for names that are also normal English or Swedish words.
export const SKILLS: { label: string; pattern: RegExp }[] = [
  { label: "JavaScript", pattern: t("javascript") },
  { label: "TypeScript", pattern: t("typescript") },
  { label: "Python", pattern: t("python") },
  { label: "Java", pattern: t("java") },
  { label: "Kotlin", pattern: t("kotlin") },
  { label: "C#", pattern: t("c#") },
  { label: "C++", pattern: t("c++") },
  // "Go" is also an English verb ("Go for it"), so plain Go must sit in a list: "Go, Python", "Go / Golang".
  { label: "Go", pattern: /\b[Gg]olang\b|\bGo(?=\s*[,/)]|\s+(?:and|or|och|eller)\b)/ },
  { label: "Rust", pattern: /\bRust\b/ },
  { label: "PHP", pattern: t("php") },
  { label: "Ruby", pattern: /\bRuby\b/ },
  { label: "Swift", pattern: /\bSwift(UI)?\b/ },
  { label: "Scala", pattern: t("scala") },
  { label: "React", pattern: /\bReact(\.?js)?\b/ },
  { label: "React Native", pattern: t("react native") },
  { label: "Angular", pattern: t("angular") },
  { label: "Vue", pattern: t("vue", "vue.js", "vuejs") },
  { label: "Next.js", pattern: t("next.js", "nextjs") },
  { label: "Svelte", pattern: t("svelte", "sveltekit") },
  { label: "HTML", pattern: t("html", "html5") },
  { label: "CSS", pattern: t("css", "css3") },
  { label: "Node.js", pattern: t("node.js", "nodejs") },
  { label: ".NET", pattern: t(".net", "asp.net", "dotnet", ".net core") },
  { label: "Spring", pattern: /\bSpring( Boot)?\b/ },
  { label: "Django", pattern: t("django") },
  { label: "FastAPI", pattern: t("fastapi") },
  { label: "GraphQL", pattern: t("graphql") },
  { label: "REST", pattern: /\bREST(ful)?\b/ },
  { label: "Android", pattern: t("android") },
  { label: "iOS", pattern: t("ios") },
  { label: "Flutter", pattern: /\bFlutter\b/ },
  { label: "AWS", pattern: t("aws", "amazon web services") },
  { label: "Azure", pattern: t("azure") },
  { label: "GCP", pattern: t("gcp", "google cloud") },
  { label: "Docker", pattern: t("docker") },
  { label: "Kubernetes", pattern: t("kubernetes", "k8s") },
  { label: "Terraform", pattern: t("terraform") },
  { label: "CI/CD", pattern: t("ci/cd") },
  { label: "Jenkins", pattern: t("jenkins") },
  { label: "GitHub Actions", pattern: t("github actions") },
  { label: "Linux", pattern: t("linux") },
  { label: "Git", pattern: t("git") },
  { label: "SQL", pattern: t("sql", "t-sql") },
  { label: "PostgreSQL", pattern: t("postgresql", "postgres") },
  { label: "MySQL", pattern: t("mysql") },
  { label: "MongoDB", pattern: t("mongodb") },
  { label: "Redis", pattern: t("redis") },
  { label: "Kafka", pattern: t("kafka") },
  { label: "Spark", pattern: /\b(Apache )?Spark\b/ },
  { label: "Elasticsearch", pattern: t("elasticsearch") },
  { label: "Power BI", pattern: t("power bi", "powerbi") },
  { label: "Snowflake", pattern: /\bSnowflake\b/ },
  { label: "Databricks", pattern: t("databricks") },
  { label: "Machine learning", pattern: t("machine learning", "maskininlärning") },
  { label: "LLM", pattern: t("llm", "llms") },
  { label: "TensorFlow", pattern: t("tensorflow") },
  { label: "PyTorch", pattern: t("pytorch") },
  { label: "Embedded", pattern: t("embedded", "inbyggda system") },
  { label: "AUTOSAR", pattern: t("autosar") },
  { label: "MATLAB", pattern: t("matlab") },
  { label: "Simulink", pattern: t("simulink") },
  { label: "PLC", pattern: t("plc") },
  { label: "Selenium", pattern: t("selenium") },
  { label: "Cypress", pattern: /\bCypress\b/ },
  { label: "Playwright", pattern: /\bPlaywright\b/ },
  { label: "SAP", pattern: /\bSAP\b/ },
  { label: "Salesforce", pattern: t("salesforce") },
  { label: "ServiceNow", pattern: t("servicenow") },
  { label: "Figma", pattern: t("figma") },
  { label: "Agile", pattern: t("agile", "agilt", "agila") },
  { label: "Scrum", pattern: t("scrum") },
];

export const MAX_SKILLS = 8;

export function findSkills(text: string): string[] {
  return SKILLS.filter((s) => s.pattern.test(text))
    .map((s) => s.label)
    .slice(0, MAX_SKILLS);
}
