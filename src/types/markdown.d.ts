// next.config.mjs: webpack asset/source → import file .md nhận về chuỗi nội dung.
declare module '*.md' {
  const content: string;
  export default content;
}
