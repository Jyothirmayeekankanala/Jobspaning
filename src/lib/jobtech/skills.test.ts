import { describe, expect, it } from "vitest";
import { findSkills, MAX_SKILLS } from "./skills";

describe("findSkills", () => {
  it("finds names with symbols and common spellings", () => {
    const text = "Du har erfarenhet av C#, C++ och ASP.NET. Vi använder Node.js, React och TypeScript i AWS.";
    expect(findSkills(text)).toEqual(["TypeScript", "C#", "C++", "React", "Node.js", ".NET", "AWS"]);
  });

  it("does not match a word inside a longer word", () => {
    expect(findSkills("Vi söker en JavaScript-utvecklare med MySQL")).toEqual(["JavaScript", "MySQL"]);
    expect(findSkills("GitHub och GitLab")).toEqual([]);
    expect(findSkills("Besök example.net")).toEqual([]);
  });

  it("ignores normal words that are also tech names", () => {
    const text = "We react fast, rest well and spring into action. Resten av teamet går i rust.";
    expect(findSkills(text)).toEqual([]);
  });

  it("matches Go only as a language", () => {
    expect(findSkills("Go for it. Let's go!")).toEqual([]);
    expect(findSkills("Främst: Go / Golang")).toEqual(["Go"]);
    expect(findSkills("Go, Python och Rust")).toEqual(["Python", "Go", "Rust"]);
  });

  it("matches Java with a Swedish suffix after a hyphen", () => {
    expect(findSkills("Java-utvecklare")).toEqual(["Java"]);
  });

  it("returns at most MAX_SKILLS skills", () => {
    const text = "JavaScript TypeScript Python Java Kotlin C# C++ PHP Scala Docker";
    expect(findSkills(text)).toHaveLength(MAX_SKILLS);
  });
});
