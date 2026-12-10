const { DateTime } = require("luxon");
const pluginRss = require("@11ty/eleventy-plugin-rss");
const pluginSyntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginSyntaxHighlight, {
    templateFormats: ["njk", "md"],
  });

  eleventyConfig.addPassthroughCopy({ "assets/img": "img" });
  eleventyConfig.addPassthroughCopy({ "assets/js": "js" });
  eleventyConfig.addPassthroughCopy({ "assets/css": "css" });
  eleventyConfig.addPassthroughCopy("images");
  eleventyConfig.addPassthroughCopy("CV");
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("js");
  eleventyConfig.addPassthroughCopy("CNAME");
  eleventyConfig.addPassthroughCopy("ads.txt");
  eleventyConfig.addPassthroughCopy("index.html");
  eleventyConfig.addPassthroughCopy("404.html");
  eleventyConfig.addPassthroughCopy("blog");
  eleventyConfig.addPassthroughCopy("resume");
  eleventyConfig.addPassthroughCopy("feed.xml");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("sitemap.xml");
  eleventyConfig.addPassthroughCopy("llms.txt");
  eleventyConfig.addPassthroughCopy(".nojekyll");

  for (const path of ["README.md", "content/pages/index.md", "content/pages/resume.md", "feed.xml.njk", "robots.njk"]) {
    eleventyConfig.ignores.add(path);
  }
  eleventyConfig.addWatchTarget("assets/css/");
  eleventyConfig.addWatchTarget("assets/js/");

  eleventyConfig.addFilter("capitalize", (value) => {
    if (!value) return "";
    const str = String(value);
    return str.charAt(0).toUpperCase() + str.slice(1);
  });

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: "utc" }).toLocaleString(DateTime.DATE_FULL);
  });

  eleventyConfig.addFilter("formatTag", (value) => {
    if (!value) return "";
    return String(value)
      .split("-")
      .filter(Boolean)
      .map(part => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
      .join(" ");
  });

  eleventyConfig.addFilter("uniqueTags", (items = []) => {
    const tags = new Set();
    for (const item of items) {
      const list = Array.isArray(item.data?.tags) ? item.data.tags : [];
      for (const tag of list) {
        if (typeof tag === "string" && !tag.startsWith("_")) {
          tags.add(tag);
        }
      }
    }
    return Array.from(tags).sort((a, b) => a.localeCompare(b));
  });

  eleventyConfig.addFilter("htmlDateString", (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("yyyy-LL-dd");
  });

  eleventyConfig.addCollection("notes", (collectionApi) => {
    return collectionApi
      .getFilteredByGlob("./content/notes/*.md")
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("recentNotes", (collectionApi) => {
    return collectionApi
      .getFilteredByGlob("./content/notes/*.md")
      .sort((a, b) => b.date - a.date)
      .slice(0, 3);
  });

  eleventyConfig.addCollection("projects", (collectionApi) => {
    return collectionApi
      .getFilteredByGlob("./content/pages/work/*.md")
      .sort((a, b) => (a.data.order || 0) - (b.data.order || 0));
  });

  eleventyConfig.addCollection("featuredProjects", (collectionApi) => {
    return collectionApi
      .getFilteredByGlob("./content/pages/work/*.md")
      .filter((item) => item.data.featured)
      .sort((a, b) => (a.data.order || 0) - (b.data.order || 0));
  });

  return {
    dir: {
      input: ".",
      includes: "includes",
      data: "data",
      layouts: "layouts",
      output: "dist",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    templateFormats: ["md", "njk", "11ty.js"],
    passthroughFileCopy: true,
  };
};
