import { useEffect, useState, useMemo } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import ProfileDropdown from "../components/ProfileDropdown";
import useFetchUser from "../utils/useFetchUser";

// --- Icons (Keep as is) ---
const SearchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);
const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const SpinnerIcon = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);
// --- End Icons ---

// --- Pagination Constants ---
const Home = () => {
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredConsultants, setFilteredConsultants] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [selectedFilterField, setSelectedFilterField] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [sortConfig, setSortConfig] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const user = useFetchUser();
  const navigate = useNavigate();

  // --- Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1); // Updated to use backend meta
  const ITEMS_PER_PAGE = 10; // Keep consistent with backend


  // --- Configuration ---
  const filterOptions = [
    { value: "status", label: "Status" },
  ];
  const statusOptions = ["Open", "inProgress", "Closed"];

  // --- Fetch Data ---
  useEffect(() => {
    const fetchConsultations = async () => {
      setLoading(true);
      setError(null);
      //setCurrentPage(1); // Reset page when fetching new data
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          console.warn("No token found, redirecting to login.");
          navigate("/login");
          return;
        }
        const response = await api.get(
          "/consultations",
          {   headers: { Authorization: `Bearer ${token}` },
          params: {
            page: currentPage,
            limit: ITEMS_PER_PAGE,
            filterField: selectedFilterField,
            filterValue: filterValue,
            searchTerm: searchTerm, // Include searchTerm in the request
          },
        });

        const { data, meta } = response.data;


        setConsultations(data);
        setTotalPages(meta.totalPages); // Update total pages from backend
        // Initial filtering/sorting is handled by the next useEffect
      } catch (err) {
        console.error("Error fetching consultations:", err);
        setError("Failed to load patient data. Please try again later.");
        if (err.response && err.response.status === 401) {
           console.warn("Unauthorized access detected, redirecting to login.");
           localStorage.removeItem("token");
           navigate("/login");
        }
        setConsultations([]);

       // setFilteredConsultants([]); // Clear filtered list on error too
      } finally {
        setLoading(false);
      }
    };
    fetchConsultations();
  }, [navigate, currentPage, selectedFilterField, filterValue, searchTerm]);

  // --- Search, Filter, and Sort Logic (Combined Effect) ---
  // Use useMemo to optimize the calculation of filtered/sorted data
  const processedConsultants = useMemo(() => {
    let results = [...consultations];

    // Apply search filter
    if (searchTerm) {
        const lowerSearchTerm = searchTerm.toLowerCase();
        results = results.filter((consultant) => {
            const patientId = consultant.consultationId?.toString().toLowerCase() ?? "";
            const name = consultant.userName?.toLowerCase() ?? "";
            //const status = consultant.status?.toLowerCase() ?? "";
            const email = consultant.userEmail?.toLowerCase() ?? "";
            const phone = consultant.mobileNumber?.toLowerCase() ?? "";
            return (
                patientId.includes(lowerSearchTerm) ||
                name.includes(lowerSearchTerm) ||
               // status.includes(lowerSearchTerm) ||
                email.includes(lowerSearchTerm) ||
                phone.includes(lowerSearchTerm)
            );
        });
    }

    // Apply specific filters (if applied via the filter section)
    if (selectedFilterField && filterValue) {
      results = results.filter((consultant) => {
        const fieldValue = consultant[selectedFilterField];
        if (fieldValue === null || fieldValue === undefined) return false;
        const lowerFilterValue = filterValue.toLowerCase();
        if (selectedFilterField === "status") {
          return fieldValue.toLowerCase() === lowerFilterValue;
        } else if (["userName", "userEmail", "mobileNumber"].includes(selectedFilterField)) {
          return fieldValue.toLowerCase().includes(lowerFilterValue);
        }
        return false;
      });
    }

    // Apply sorting
    if (sortConfig !== null) {
      results.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        if (["createDate", "updatedDate", "dateOfBirth"].includes(sortConfig.key)) {
          aVal = aVal ? new Date(aVal) : new Date(0);
          bVal = bVal ? new Date(bVal) : new Date(0);
          // if (isNaN(aVal.getTime())) aVal = new Date(0);
          // if (isNaN(bVal.getTime())) bVal = new Date(0);
        } else {
          aVal = aVal ?? "";
          bVal = bVal ?? "";
          if (typeof aVal === "string") aVal = aVal.toLowerCase();
          if (typeof bVal === "string") bVal = bVal.toLowerCase();
        }
        if (aVal < bVal) return sortConfig.direction === "ascending" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "ascending" ? 1 : -1;
        return 0;
      });
    }
    return results;
  }, [searchTerm, consultations, sortConfig, filterValue, selectedFilterField]);

  // Update filteredConsultants state when processedConsultants changes
  useEffect(() => {
    setFilteredConsultants(processedConsultants);
    // Reset to page 1 whenever the underlying data changes significantly
    // This happens automatically if the dependencies of useMemo change
    // setCurrentPage(1); // Consider if resetting page here is always desired
  }, [processedConsultants]);


  // --- Filter Application ---
  const applyFilters = () => {

    if (!selectedFilterField || !filterValue) {
      console.warn("Filter field or value is missing.");
      return;
    }
   
    setError(null); 
    setCurrentPage(1);
   
  };

  // --- Clear Filters ---
  const clearFilters = () => {
    setSelectedFilterField('');
    setFilterValue('');
    setError(null);
    setCurrentPage(1); // Reset page when clearing filters
    // The filtering logic is handled by `processedConsultants` useMemo.
   // setShowFilter(false);
  };

  // --- Search Handler ---
  const handleSearchChange = (e) => {
      setSearchTerm(e.target.value);
      setCurrentPage(1); // Reset page when search term changes
  };


  // --- Navigation ---
  const handlePatientClick = (patientId) => {
    if (!patientId) return;
    navigate(`/patient/${patientId}`);
  };

  // --- Action Handlers ---
  const handleViewClick = (e, patientId) => {
    e.stopPropagation();
    if (!patientId) return;
    navigate(`/patient/${patientId}`);
  };

  const handleDeleteClick = async (e, patientId, patientName) => {
    e.stopPropagation();
    if (!patientId) return;

    if (window.confirm(`Are you sure you want to delete patient "${patientName}" (ID: ${patientId})? This action cannot be undone.`)) {
      setDeletingId(patientId);
      setError(null);
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setError("Authentication error. Please log in again.");
          navigate("/login");
          return;
        }
        await api.delete(`/consultations/${patientId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Update the *original* data source. The useMemo will recalculate.
        const updatedConsultations = consultations.filter(c => c.consultationId !== patientId);
        setConsultations(updatedConsultations);

        // Adjust current page if the last item on the last page was deleted
        const newTotalItems = updatedConsultations.length;
        const newTotalPages = Math.ceil(newTotalItems / ITEMS_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
            setCurrentPage(newTotalPages);
        } else if (newTotalItems === 0) {
            setCurrentPage(1); // Reset to 1 if list becomes empty
        }

      } catch (err) {
        console.error("Error deleting patient:", patientId, err);
        const errorMsg = err.response?.data?.message || err.message || "An unknown error occurred.";
        setError(`Failed to delete patient ${patientName}. Error: ${errorMsg}`);
      } finally {
        setDeletingId(null);
      }
    }
  };


  // --- Formatting (Keep as is) ---
  const formatDateAndTime = (dateString) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid Date";
      const optionsDate = { year: 'numeric', month: '2-digit', day: '2-digit' };
      const optionsTime = { hour: 'numeric', minute: '2-digit', hour12: true };
      const formattedDate = date.toLocaleDateString('en-US', optionsDate);
      const formattedTime = date.toLocaleTimeString('en-US', optionsTime);
      return `${formattedDate} ${formattedTime}`;
    } catch (error) {
      console.error("Error formatting date:", dateString, error);
      return "Format Error";
    }
  };
   const formatDate = (dateString) => {
    if (!dateString) return "N/A";
     try {
       const date = new Date(dateString);
       if (isNaN(date.getTime())) return "Invalid Date";
       const optionsDate = { year: 'numeric', month: '2-digit', day: '2-digit' };
       return date.toLocaleDateString('en-US', optionsDate);
     } catch (error) {
       console.error("Error formatting date:", dateString, error);
       return "Format Error";
     }
   };

  // --- Sorting ---
  const requestSort = (key) => {
    let direction = "ascending";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    }
    setSortConfig({ key, direction });
    setCurrentPage(1); // Reset page when sorting changes
  };

  const getSortIndicator = (key) => {
    if (sortConfig && sortConfig.key === key) {
      return sortConfig.direction === "ascending" ? " ▲" : " ▼";
    }
    return "";
  };

  // --- Pagination Calculation ---
  const totalItems = filteredConsultants.length;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE,  processedConsultants.length); // Ensure endIndex doesn't exceed total items
 const currentItems = consultations;
 //With this line:
//const currentItems = processedConsultants.slice(startIndex, endIndex);
  // --- Pagination Handlers ---
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo(0, 0); // Optional: Scroll to top on page change
    }
  };


  // --- Render ---
  return (
    <div className="bg-gradient-to-r from-gray-100 to-gray-200 min-h-screen p-4 sm:p-6">
       {/* Header */}
       <header className="bg-white shadow-sm rounded-lg p-3 sm:p-4 mb-5 sm:mb-6 flex justify-between items-center">
        <h1 className="text-lg sm:text-xl font-semibold text-gray-800">
          Patient List
        </h1>
        {user && <ProfileDropdown user={user} />}
      </header>

      {/* Error Display */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <button onClick={() => setError(null)} className="absolute top-0 bottom-0 right-0 px-4 py-3" aria-label="Close">
            <span className="text-xl">×</span>
          </button>
        </div>
      )}

     {/* Search and Filter Controls */}
     <div className="flex justify-end items-center gap-4 mb-6">
        <div className="flex-grow md:flex-grow-0 md:w-full md:max-w-lg lg:max-w-xl">
          <div className="relative flex items-stretch w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
              <SearchIcon />
            </div>
            <input
              type="text"
              placeholder="Search Patients..."
              className="relative block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-l-lg shadow-sm bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
              value={searchTerm}
              // Use the dedicated handler to reset page
              onChange={handleSearchChange}
              aria-label="Search Patients"
            />
            <button
              type="button"
              className="-ml-px relative inline-flex items-center gap-x-1.5 rounded-r-lg px-3 py-2.5 text-sm font-semibold text-gray-900 bg-gray-50 hover:bg-gray-100 ring-1 ring-inset ring-gray-300 focus:z-10 transition duration-150 ease-in-out"
              onClick={() => setShowFilter(!showFilter)}
              aria-expanded={showFilter}
              title={showFilter ? "Hide Filters" : "Show Filters"}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L13 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
              </svg>
              <span className="hidden sm:inline">Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      {showFilter && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 animate-fade-in-down">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            Filter Options
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="filterField" className="block text-sm font-medium text-gray-700 mb-1">
                Field to Filter
              </label>
              <select
                id="filterField"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50 p-3 bg-white"
                value={selectedFilterField}
                onChange={(e) => {
                    setSelectedFilterField(e.target.value);
                    setFilterValue(''); // Reset value when field changes
                }}
              >
                <option value="">Select Field</option>
                {filterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filterValue" className="block text-sm font-medium text-gray-700 mb-1">
                Filter Value
              </label>
              {selectedFilterField === "status" ? (
                <select
                  id="filterValue"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50 p-3 bg-white disabled:bg-gray-100"
                  value={filterValue}
                  onChange={(e) => setFilterValue(e.target.value)}
                  disabled={!selectedFilterField}
                >
                  <option value="">Select Status</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="filterValue"
                  type="text"
                  placeholder={selectedFilterField ? `Enter ${filterOptions.find(opt => opt.value === selectedFilterField)?.label || 'Value'}` : 'Select field first'}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50 p-3 disabled:bg-gray-100"
                  value={filterValue}
                  onChange={(e) => setFilterValue(e.target.value)}
                  disabled={!selectedFilterField}
                />
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row justify-end gap-3">
             <button
              type="button"
              className="bg-gray-500 hover:bg-gray-600 text-white p-3 rounded-lg shadow-md transition duration-150 ease-in-out order-2 sm:order-1"
              onClick={clearFilters} // Already resets page
            >
              Clear Filters
            </button>
            <button
              type="button"
              className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-lg shadow-md disabled:opacity-50 transition duration-150 ease-in-out order-1 sm:order-2"
              onClick={applyFilters} // Already resets page
              disabled={!selectedFilterField || !filterValue}
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden"> {/* Use overflow-hidden here */}
        {loading ? (
          <div className="p-10 text-center">
            <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-600 mt-4 font-semibold">Loading patient data...</p>
          </div>
        ) : filteredConsultants.length === 0 ? ( // Check the *filtered* length
          <div className="p-6 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-gray-600 font-semibold">No patients found.</p>
            <p className="text-sm text-gray-500">
                {searchTerm || selectedFilterField ? "Try adjusting your search or filter criteria." : "There is currently no patient data to display."}
            </p>
          </div>
        ) : (
          // Table needs overflow-x-auto for responsiveness
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {/* Headers (Keep as is, sorting already resets page) */}
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient Name</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient ID</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date of Birth</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone Number</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition" onClick={() => requestSort("createDate")} aria-sort={sortConfig?.key === 'createDate' ? sortConfig.direction : 'none'}>Created At{getSortIndicator("createDate")}</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition" onClick={() => requestSort("updatedDate")} aria-sort={sortConfig?.key === 'updatedDate' ? sortConfig.direction : 'none'}>Last Viewed{getSortIndicator("updatedDate")}</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.length > 0 ? (
               
                  currentItems.map((consultant) => (
                  <tr
                    key={consultant.consultationId}
                    className="hover:bg-gray-50 transition duration-150 ease-in-out"
                    onClick={() => handlePatientClick(consultant.consultationId)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Data Cells (Keep as is) */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{consultant.userName ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{consultant.consultationId ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(consultant.dateOfBirth)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{consultant.mobileNumber ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{consultant.userEmail ?? 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{consultant.status ?? 'N/A'}</td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateAndTime(consultant.createDate)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateAndTime(consultant.updatedDate)}</td>
                    {/* Actions Cell (Keep as is, delete logic handles page adjustment) */}
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button type="button" onClick={(e) => handleViewClick(e, consultant.consultationId)} className="text-indigo-600 hover:text-indigo-900 transition mr-3 p-1 rounded hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed" title="View Details" disabled={deletingId === consultant.consultationId} aria-label={`View details for ${consultant.userName ?? 'patient'}`}>
                        <EyeIcon /><span className="sr-only">View</span>
                      </button>
                      <button type="button" onClick={(e) => handleDeleteClick(e, consultant.consultationId, consultant.userName ?? 'this patient')} className={`p-1 rounded transition focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-500 ${ deletingId === consultant.consultationId ? 'bg-red-500 text-white cursor-wait' : 'text-red-600 hover:text-red-800 hover:bg-red-100' }`} title="Delete Patient" disabled={deletingId === consultant.consultationId} aria-label={`Delete ${consultant.userName ?? 'patient'}`} aria-live="polite">
                        {/* --- CHANGE IS HERE --- */}
                        {deletingId === consultant.consultationId ? <SpinnerIcon /> : <CloseIcon />}
                        {/* --- END CHANGE --- */}
                        <span className="sr-only">Delete</span>
                      </button>
                    </td>
                  </tr>
                  ))
                ): (  
                  <tr>
                    <td colSpan="9" className="px-6 py-4 text-center text-sm text-gray-500">No data available</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div> // End overflow-x-auto
        )}

        {/* --- START PAGINATION CONTROLS --- */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
            {/* Left Side: Results Info */}
            <div className="flex flex-1 justify-between sm:hidden">
              {/* Mobile Buttons */}
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-gray-700 self-center">
                 Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>

            {/* Right Side: Desktop Controls */}
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{endIndex}</span> of{' '}
                  <span className="font-medium">{totalItems}</span> results
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                  {/* Previous Button */}
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:text-gray-300"
                    aria-label="Previous"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                    </svg>
                  </button>

                  {/* Page Numbers (Basic Example: Current Page) */}
                  {/* You could expand this to show more page numbers */}
                  <span
                    aria-current="page"
                    className="relative z-10 inline-flex items-center bg-blue-600 px-4 py-2 text-sm font-semibold text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {currentPage}
                  </span>
                   {/* Optional: Add more page number buttons here if needed */}
                   {/* Example: Render page currentPage + 1 if it exists */}
                   {currentPage < totalPages && (
                     <button
                       onClick={() => handlePageChange(currentPage + 1)}
                       className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                     >
                       {currentPage + 1}
                     </button>
                   )}
                   {/* Example: Add ellipsis and last page if far apart */}
                   {currentPage < totalPages - 2 && (
                      <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-inset ring-gray-300 focus:outline-offset-0">...</span>
                   )}
                   {currentPage < totalPages - 1 && (
                     <button
                       onClick={() => handlePageChange(totalPages)}
                       className="relative hidden items-center px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 md:inline-flex" // Hide on smaller screens if needed
                     >
                       {totalPages}
                     </button>
                   )}


                  {/* Next Button */}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:text-gray-300"
                    aria-label="Next"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
        {/* --- END PAGINATION CONTROLS --- */}

      </div> {/* End Table Container */}
    </div> // End Main Container
  );
};

export default Home;

// Optional: Add animation classes (Keep as is)
/*
@keyframes fadeInDown {
  from { opacity: 0; transform: translate3d(0, -20px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
.animate-fade-in-down {
  animation: fadeInDown 0.5s ease-out forwards;
}
*/
