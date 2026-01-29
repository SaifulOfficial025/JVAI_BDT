import { useState } from "react";
import Container from "../../Layout/Container/Container";
import { Document, Paragraph, TextRun, Packer } from "docx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";

const Home = () => {
  const [prompt, setPrompt] = useState("");
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setConversation([]);

    try {
      const response = await fetch("http://10.10.13.76:8000/api/chat/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch data from API");
      }

      const data = await response.json();
      setConversation(data.conversation || []);
    } catch (err) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const formatSellerMessage = (message) => {
    // Split by full stop and add line breaks
    return message
      .split(/\.(?=\s|$)/)
      .filter((line) => line.trim())
      .map((line, index) => (
        <span key={index}>
          {line.trim()}
          <br />
          <br />
        </span>
      ));
  };

  const exportToDOCX = async () => {
    const paragraphs = [];

    conversation.forEach((item) => {
      if (item.role === "Buyer") {
        // Buyer: Single paragraph
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${item.role}: `,
                bold: true,
                color: "FF0000",
              }),
              new TextRun({
                text: item.message,
              }),
            ],
            spacing: {
              after: 300,
            },
          }),
        );
      } else {
        // Seller: Split by sentences and add double line breaks
        const sentences = item.message
          .split(/\.(?=\s|$)/)
          .filter((line) => line.trim());

        // Role paragraph
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${item.role}: `,
                bold: true,
                color: "00FF00",
              }),
            ],
            spacing: {
              after: 100,
            },
          }),
        );

        // Each sentence as a separate paragraph with double spacing
        sentences.forEach((sentence, index) => {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: sentence.trim(),
                }),
              ],
              spacing: {
                after: index === sentences.length - 1 ? 300 : 200,
              },
            }),
          );
        });
      }
    });

    const doc = new Document({
      sections: [
        {
          children: paragraphs,
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, "conversation.docx");
  };

  const exportToPDF = () => {
    const pdf = new jsPDF();
    let yPosition = 20;

    pdf.setFontSize(12);

    conversation.forEach((item, index) => {
      // Set color for role
      if (item.role === "Buyer") {
        pdf.setTextColor(255, 0, 0); // Red
      } else {
        pdf.setTextColor(0, 128, 0); // Green
      }

      pdf.setFont(undefined, "bold");
      pdf.text(`${item.role}:`, 10, yPosition);
      yPosition += 7;

      pdf.setTextColor(0, 0, 0); // Black for message
      pdf.setFont(undefined, "normal");

      if (item.role === "Buyer") {
        // Buyer: Normal paragraph
        const lines = pdf.splitTextToSize(item.message, 180);

        lines.forEach((line) => {
          if (yPosition > 280) {
            pdf.addPage();
            yPosition = 20;
          }
          pdf.text(line, 10, yPosition);
          yPosition += 7;
        });
      } else {
        // Seller: Split by sentences and add double line breaks
        const sentences = item.message
          .split(/\.(?=\s|$)/)
          .filter((line) => line.trim());

        sentences.forEach((sentence) => {
          const lines = pdf.splitTextToSize(sentence.trim() + ".", 180);

          lines.forEach((line) => {
            if (yPosition > 280) {
              pdf.addPage();
              yPosition = 20;
            }
            pdf.text(line, 10, yPosition);
            yPosition += 7;
          });

          // Add double line break after each sentence
          yPosition += 7;
        });
      }

      yPosition += 5; // Add space between conversations

      if (yPosition > 280) {
        pdf.addPage();
        yPosition = 20;
      }
    });

    pdf.save("conversation.pdf");
  };

  return (
    <Container>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6 text-center">
          JVAI - BDT - Conversation Generator
        </h1>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Enter your prompt:
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg min-h-[120px] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Write me conversation between buyer and seller..."
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium transition-colors"
          >
            {loading ? "Generating..." : "Generate Conversation"}
          </button>
        </form>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Conversation Display */}
        {conversation.length > 0 && (
          <div>
            <div className="flex justify-end gap-3 mb-4">
              <button
                onClick={exportToDOCX}
                className="bg-green-600 text-white py-2 px-6 rounded-lg hover:bg-green-700 font-medium transition-colors"
              >
                Export as DOCX
              </button>
              <button
                onClick={exportToPDF}
                className="bg-red-600 text-white py-2 px-6 rounded-lg hover:bg-red-700 font-medium transition-colors"
              >
                Export as PDF
              </button>
            </div>

            <div className="bg-white shadow-lg rounded-lg p-6 space-y-6">
              {conversation.map((item, index) => (
                <div key={index} className="border-b pb-4 last:border-b-0">
                  <p
                    className={`font-bold mb-2 ${
                      item.role === "Buyer" ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    {item.role}:
                  </p>
                  <div className="text-gray-700 leading-relaxed">
                    {item.role === "Buyer" ? (
                      <p>{item.message}</p>
                    ) : (
                      <div>{formatSellerMessage(item.message)}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Container>
  );
};

export default Home;
