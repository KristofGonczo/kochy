import ReactMarkdown from "react-markdown";

const NoteDetailContent = ({ data }: { data: unknown }) => {
  const text =
    typeof data === "object" &&
    data !== null &&
    "text" in data &&
    typeof data.text === "string"
      ? data.text
      : "";

  return (
    <div className="text-sm [&_a]:text-primary [&_a]:underline [&_h1]:mb-2 [&_h1]:text-xl [&_h2]:mb-2 [&_h2]:text-lg [&_li]:ml-5 [&_li]:list-disc [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2">
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
};

export default NoteDetailContent;
