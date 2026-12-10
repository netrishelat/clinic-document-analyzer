import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import ProfileDropdown from "../components/ProfileDropdown";
import useFetchUser from "../utils/useFetchUser";

// --- SVG Icon Components ---

const UserCircleIcon = ({ className = "h-6 w-6" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    className={className}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
    />
  </svg>
);

const PhoneIcon = ({ className = "h-5 w-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    className={className}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 6.75Z"
    />
  </svg>
);

const EnvelopeIcon = ({ className = "h-5 w-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    className={className}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
    />
  </svg>
);

// --- REMOVED CalendarIcon and PhysicianIcon as they are no longer used ---

const CloseIcon = ({ className = "h-5 w-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    className={className}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 18 18 6M6 6l12 12"
    />
  </svg>
);

// --- Helper Functions ---
const formatAge = (dobString) => {
  if (!dobString) return "N/A";
  try {
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return "Invalid DOB";
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? `${age} Y` : "Invalid DOB";
  } catch (error) {
    console.error("Error calculating age:", dobString, error);
    return "Age Error";
  }
};

const formatGender = (gender) => {
  if (!gender) return "N/A";
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
};

const PatientDetails = () => {
  const { patientId } = useParams();
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctorsNote, setDoctorsNote] = useState("");
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [activeTab, setActiveTab] = useState("medicalRecords"); // Default to medicalRecords
  const [isSaving, setIsSaving] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const user = useFetchUser();
  const navigate = useNavigate();

  // Inside the PatientDetails component, add these state variables:

  useEffect(() => {
    const fetchPatientDetails = async () => {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Authentication token is missing. Please log in.");
        setLoading(false);
        navigate("/login");
        return;
      }

      try {
        const response = await api.get(
          `/consultations/${patientId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setPatientData(response.data);
        setDoctorsNote(response.data.doctorNote || "");
      } catch (err) {
        console.error("Error fetching patient details:", err);
        if (err.response && err.response.status === 401) {
          setError("Unauthorized. Please log in again.");
          localStorage.removeItem("token");
          navigate("/login");
        } else {
          setError(
            err.response?.data?.message ||
              "Failed to fetch patient details. The patient may not exist or there was a server error."
          );
        }
        setPatientData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPatientDetails();
  }, [patientId, navigate]);

  const handleSave = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Authentication token is missing. Please log in.");
      navigate("/login");
      return;
    }
    setIsSaving(true);
    setError(null);

    try {
      await api.put(
        `/consultations/${patientId}`,
        { doctorNote: doctorsNote },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      alert("Doctor's note saved successfully!");
      setPatientData((prev) => ({ ...prev, doctorNote: doctorsNote }));
    } catch (err) {
      console.error("Error saving doctor's note:", err);
      if (err.response && err.response.status === 401) {
        setError("Unauthorized. Please log in again.");
        localStorage.removeItem("token");
        navigate("/login");
      } else {
        setError(
          err.response?.data?.message ||
            "Failed to save doctor's note. Please try again."
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDocumentClick = (document) => {
    if (!document || !document.uploadData || !document.fileType) {
      console.error("Invalid document data:", document);
      setError("Cannot display document: Invalid data.");
      setSelectedDocument(null);
      return;
    }
    const fileExtension = document.fileName?.split(".").pop()?.toLowerCase();
    const mimeType = document.fileType.split("/")[1]?.toLowerCase();
    const supportedExtensions = ["pdf", "png", "jpg", "jpeg", "gif", "txt"];
    const supportedMimeTypes = ["pdf", "png", "jpeg", "gif", "plain"];

    const effectiveType = fileExtension || mimeType;

    if (
      !supportedExtensions.includes(effectiveType) &&
      !supportedMimeTypes.includes(effectiveType)
    ) {
      setError(
        `File type ".${
          fileExtension || mimeType
        }" may not be viewable in the browser. Consider adding download functionality.`
      );
      // Optionally decide if you still want to try opening it
      // setSelectedDocument(null);
      // return;
    }

    if (selectedDocument && selectedDocument.id === document.id) {
      setSelectedDocument(null);
    } else {
      setSelectedDocument({
        ...document,
        viewerType: effectiveType === "plain" ? "txt" : effectiveType,
      });
    }
  };

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    setSelectedDocument(null);
  };

  const handleAiSubmit = async (event) => {
    event.preventDefault();
    const question = chatQuestion.trim();
    if (!question) return;

    setChatLoading(true);
    setChatError("");
    setChatMessages((messages) => [...messages, { role: "user", content: question }]);

    try {
      const response = await api.post("/ask-ai", {
        question,
        conversationId: conversationId || undefined,
        patientId,
      });
      setConversationId(response.data.conversationId);
      setChatMessages((messages) => [
        ...messages,
        { role: "assistant", content: response.data.aiResponse },
      ]);
      setChatQuestion("");
    } catch (err) {
      setChatError(
        err.response?.data?.error ||
          "The AI assistant could not generate a response."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const clearAiConversation = async () => {
    if (conversationId) {
      try {
        await api.delete(`/ask-ai/conversations/${conversationId}`);
      } catch {
        // Clear the local view even if the server conversation has already expired.
      }
    }
    setConversationId("");
    setChatMessages([]);
    setChatError("");
  };

  // --- Render Logic ---

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div role="status" aria-live="polite" className="text-center">
          <svg
            className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Loading patient details...
        </div>
      </div>
    );
  }

  if (error && !patientData) {
    return (
      <div className="container mx-auto p-4">
        <div
          role="alert"
          className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative"
        >
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          {/* Add a close button for the main error if needed */}
        </div>
      </div>
    );
  }

  if (!patientData) {
    return (
      <div className="container mx-auto p-4">
        <div role="alert" className="text-center text-gray-600 mt-10">
          Patient not found or could not be loaded.
        </div>
      </div>
    );
  }

  // --- Main Patient Details Render ---
  return (
    <div className="container mx-auto p-4 sm:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm rounded-lg p-3 sm:p-4 mb-5 sm:mb-6 flex justify-between items-center">
        <h1 className="text-lg sm:text-xl font-semibold text-gray-800">
          Patient Details
        </h1>
        {user && <ProfileDropdown user={user} />}
      </header>

      {/* Display Error Messages */}
      {error && (
        <div
          className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6"
          role="alert"
        >
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <button
            onClick={() => setError(null)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
            aria-label="Close"
          >
            <CloseIcon className="h-5 w-5" /> {/* Use SVG Component */}
          </button>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg p-4 sm:p-6">
        {/* Patient Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center border-b pb-4 mb-4 gap-4">
          <div className="flex-shrink-0">
            <UserCircleIcon className="h-12 w-12 text-gray-400" />{" "}
            {/* Use SVG Component */}
          </div>
          <div className="flex-grow">
            <h2 className="text-xl font-semibold text-gray-800">
              {patientData.userName || "N/A"}
            </h2>
            <p className="text-gray-600">
              {formatAge(patientData.dateOfBirth)},{" "}
              {formatGender(patientData.gender)}
            </p>
          </div>
          <div className="text-left sm:text-right mt-2 sm:mt-0 w-full sm:w-auto">
            <p className="text-gray-600 flex items-center gap-1">
              <PhoneIcon className="h-4 w-4 text-gray-500" />{" "}
              {/* Use SVG Component */}
              {patientData.mobileNumber || "N/A"}
            </p>
            <p className="text-gray-600 flex items-center gap-1">
              <EnvelopeIcon className="h-4 w-4 text-gray-500" />{" "}
              {/* Use SVG Component */}
              {patientData.userEmail || "N/A"}
            </p>
          </div>
        </div>

        {/* --- REMOVED Visit Info Section --- */}

        {/* Reason */}
        <div className="border-b pb-4 mb-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            Reason for Visit
          </h3>
          <p className="text-gray-700 text-sm">
            {patientData.problemDetails || "N/A"}
          </p>
        </div>

        {/* Tabbed Navigation */}
        <div className="mb-4">
          <nav className="flex border-b overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
            {["medicalRecords", "aiAssistant"].map((tab) => (
              <button
                key={tab}
                className={`px-3 sm:px-4 py-2 -mb-px text-sm sm:text-base whitespace-nowrap ${
                  activeTab === tab
                    ? "border-b-2 border-indigo-600 text-indigo-600 font-semibold"
                    : "text-gray-600 hover:text-indigo-500 hover:border-b-2 hover:border-gray-300"
                }`}
                onClick={() => handleTabChange(tab)}
              >
                {tab
                  .replace(/([A-Z])/g, " $1")
                  .replace(/^./, (str) => str.toUpperCase())}
              </button>
            ))}
          </nav>

          {/* Tab Content */}
          <div className="mt-4 min-h-[150px]">
            {/* --- REMOVED: Vitals Section --- */}

            {/* Medical Records Tab */}
            {activeTab === "medicalRecords" && (
              <div className="mt-4">
        
               

                {patientData.uploads &&
                  patientData.uploads.length > 0 && ( // Checks if there are uploads
                    <div>
                      <div className="flex flex-row flex-wrap gap-3">
                        {patientData.uploads.map(
                          (
                            upload // Iterates through the uploads array
                          ) => (
                            <div
                              key={upload.id}
                              className={`border p-2 rounded-md shadow-sm hover:shadow-lg transition-shadow duration-150 cursor-pointer min-w-[150px] max-w-[250px] ${
                                selectedDocument?.id === upload.id
                                  ? "bg-indigo-100 border-indigo-400 ring-1 ring-indigo-400"
                                  : "bg-white hover:bg-gray-50"
                              }`}
                              onClick={() => handleDocumentClick(upload)} // Sets the document to be viewed
                              title={`View ${upload.fileName}`}
                            >
                              {/* No icon needed here based on original code */}
                              <div className="text-sm font-medium text-blue-600 hover:underline truncate">
                                {/* THIS LINE DISPLAYS THE FILE NAME */}
                                {upload.fileName || "Unnamed File"}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {/* This line displays the file type */}
                                {upload.fileType
                                  ? upload.fileType.split("/")[1]?.toUpperCase()
                                  : "N/A"}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>
            )}

            {activeTab === "aiAssistant" && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-800">Clinical AI Assistant</h3>
                    <p className="text-xs text-gray-500">
                      Uses patient context and this conversation. Not a diagnostic tool.
                    </p>
                  </div>
                  {chatMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAiConversation}
                      className="text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="mb-3 max-h-72 min-h-32 space-y-3 overflow-y-auto rounded border bg-white p-3">
                  {chatMessages.length === 0 && (
                    <p className="text-sm text-gray-500">
                      Ask for a summary of the records or identify items that need clinician review.
                    </p>
                  )}
                  {chatMessages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                        message.role === "user"
                          ? "ml-auto bg-indigo-600 text-white"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {message.content}
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="w-fit rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-500">
                      Analyzing...
                    </div>
                  )}
                </div>

                {chatError && (
                  <p className="mb-2 text-sm text-red-600" role="alert">
                    {chatError}
                  </p>
                )}

                <form onSubmit={handleAiSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={chatQuestion}
                    onChange={(event) => setChatQuestion(event.target.value)}
                    placeholder="Ask about this patient's records..."
                    className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatQuestion.trim()}
                    className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}

            {/* --- REMOVED: Medications Tab --- */}
            {/* --- REMOVED: Lab Results Tab --- */}
            {/* --- REMOVED: Appointments Tab --- */}
          </div>
        </div>

        {/* Doctor's Note and Documents */}
        <div className="border-t pt-4 mt-4">
          {/* Doctor's Note */}
          <div className="mb-4">
            <label
              htmlFor="doctorsNote"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Doctor&apos;s Note
            </label>
            <textarea
              id="doctorsNote"
              rows="4"
              value={doctorsNote}
              onChange={(e) => setDoctorsNote(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              placeholder="Enter notes here..."
            ></textarea>
          </div>
          <div className="flex justify-end mb-6">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className={`inline-flex justify-center items-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isSaving ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Saving...
                </>
              ) : (
                "Save Note"
              )}
            </button>
          </div>

 
        </div>
      </div>

      {/* Document Viewer Modal */}
      {selectedDocument && (
        <div
          className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 transition-opacity duration-300 ease-in-out"
          onClick={() => setSelectedDocument(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="document-viewer-title"
        >
          <div
            className="bg-white rounded-lg shadow-xl overflow-hidden max-w-4xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center p-3 bg-gray-100 border-b">
              <span
                id="document-viewer-title"
                className="font-semibold text-gray-700 truncate"
                title={selectedDocument.fileName}
              >
                {selectedDocument.fileName || "Document Viewer"}
              </span>
              <button
                onClick={() => setSelectedDocument(null)}
                className="p-1 rounded-full text-gray-500 hover:bg-gray-300 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-1"
                aria-label="Close document viewer"
              >
                <CloseIcon className="h-4 w-4" /> {/* Use SVG Component */}
              </button>
            </div>
            {/* Modal Body - File Viewer */}
            <div className="p-1 overflow-auto flex-grow">
              {selectedDocument.viewerType === "pdf" ? (
                <iframe
                  title={selectedDocument.fileName}
                  src={selectedDocument.uploadData}
                  className="h-[75vh] w-full"
                />
              ) : selectedDocument.viewerType === "txt" ? (
                <iframe
                  title={selectedDocument.fileName}
                  src={selectedDocument.uploadData}
                  className="h-[75vh] w-full"
                />
              ) : (
                <img
                  src={selectedDocument.uploadData}
                  alt={selectedDocument.fileName}
                  className="mx-auto max-h-[75vh] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div> // End Container
  );
};

export default PatientDetails;
