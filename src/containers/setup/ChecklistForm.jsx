import React, { useState, useEffect } from "react";
import { MdDelete, MdAdd } from "react-icons/md";
import {
  createChecklist,
  allinfobuildingtoflat,
  getPurposeByProjectId,
  getPhaseByPurposeId,
  GetstagebyPhaseid,
  getCategoryTreeByProject,
  createChecklistQuestion,
  createChecklistItemOPTIONSS,
  getChecklistById,
  updateChecklistById,
  deleteChecklistItem,
  deleteChecklistItemOption,
} from "../../api";
import { showToast } from "../../utils/toast";
import * as XLSX from "xlsx";
import axios from "axios";
import SideBarSetup from "../../components/SideBarSetup";
import { useTheme } from "../../ThemeContext";
import { checklistInstance, projectInstance } from '../../api/axiosInstance';
import { useSidebar } from "../../components/SidebarContext";

const ChecklistForm = ({
  setShowForm,
  checklist,
  projectOptions = [],
  onChecklistCreated,
  initialFromPermit,
}) => {
  const { theme } = useTheme();
  const { sidebarOpen } = useSidebar();

  // Color palette - exact same as main component
  const palette =
    theme === "dark"
      ? {
        selectText: "text-yellow-300",
        selectBg: "bg-[#191919]",
        bg: "#0a0a0f",
        card: "bg-gradient-to-br from-[#191919] to-[#181820]",
        text: "text-yellow-100",
        textSecondary: "text-yellow-200/70",
        border: "border-yellow-600/30",
        tableHead: "bg-[#191919] text-yellow-300 border-yellow-600/30",
        tableRow: "hover:bg-yellow-900/5 border-yellow-600/10",
        shadow: "shadow-2xl shadow-yellow-900/20",
        primary:
          "bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-semibold hover:from-yellow-600 hover:to-yellow-700",
        secondary:
          "bg-gradient-to-r from-yellow-900 to-yellow-800 text-yellow-100 hover:from-yellow-800 hover:to-yellow-700",
        badge:
          "bg-gradient-to-r from-yellow-300 via-yellow-400 to-yellow-500",
        badgeText: "text-yellow-900 font-bold",
        success:
          "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:from-emerald-700 hover:to-emerald-800",
        warning:
          "bg-gradient-to-r from-amber-600 to-amber-700 text-white hover:from-amber-700 hover:to-amber-800",
        danger:
          "bg-gradient-to-r from-red-600 to-red-700 text-white hover:from-red-700 hover:to-red-800",
        info: "bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800",
      }
      : {
        selectText: "text-gray-900",
        selectBg: "bg-white",
        bg: "#f7f4f0", // page background like screenshot
        card: "bg-white", // main card pure white
        text: "text-orange-900",
        textSecondary: "text-orange-700/80",
        border: "border-orange-200",
        tableHead: "bg-orange-50 text-orange-700 border-orange-200",
        tableRow: "hover:bg-orange-50 border-orange-100",
        shadow: "shadow-lg shadow-orange-200/60",
        primary:
          "bg-orange-500 text-white font-semibold hover:bg-orange-600",
        secondary:
          "bg-orange-100 text-orange-800 hover:bg-orange-200",
        badge:
          "bg-orange-100",
        badgeText: "text-orange-900 font-semibold",
        success:
          "bg-emerald-500 text-white hover:bg-emerald-600",
        warning:
          "bg-amber-500 text-white hover:bg-amber-600",
        danger:
          "bg-red-500 text-white hover:bg-red-600",
        info: "bg-orange-500 text-white hover:bg-orange-600",
      };

  const SIDEBAR_WIDTH = 0;

  // State variables





  const [projectId, setProjectId] = useState("");
  const [buildings, setBuildings] = useState([]);
  const [levels, setLevels] = useState([]);
  const [zones, setZones] = useState([]);
  const [subzones, setSubzones] = useState([]); // NEW: Added subzones state
  const [flats, setFlats] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [selectedZone, setSelectedZone] = useState("");
  const [selectedSubzone, setSelectedSubzone] = useState(""); // NEW: Added subzone selection
  const [selectedFlat, setSelectedFlat] = useState("");
  const [userData, setUserData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const contentMarginLeft = sidebarOpen ? SIDEBAR_WIDTH : 0;

  const [purposes, setPurposes] = useState([]);
  const [phases, setPhases] = useState([]);
  const [stages, setStages] = useState([]);
  const [selectedPurpose, setSelectedPurpose] = useState("");
  const [selectedPhase, setSelectedPhase] = useState("");
  const [selectedStage, setSelectedStage] = useState("");
  const [skipInitializer, setSkipInitializer] = useState(false);

  const [categoryTree, setCategoryTree] = useState([]);
  const [category, setCategory] = useState("");
  const [cat1, setCat1] = useState("");
  const [cat2, setCat2] = useState("");
  const [cat3, setCat3] = useState("");
  const [cat4, setCat4] = useState("");
  const [cat5, setCat5] = useState("");
  const [cat6, setCat6] = useState("");

  const [options, setOptions] = useState([{ value: "", submission: "P" }]);
  const [questions, setQuestions] = useState([
    { question: "", options: [], photo_required: false },
  ]);

  const [numOfQuestions, setNumOfQuestions] = useState(1);
  const isEdit = !!(checklist && checklist.id);
  const [checklistName, setChecklistName] = useState("");

  useEffect(() => {
    if (initialFromPermit && !checklist) {
      const { checklistName: nameFromPermit, questions: questionsFromPermit } =
        initialFromPermit;

      if (nameFromPermit) {
        setChecklistName(nameFromPermit);
      }

      if (Array.isArray(questionsFromPermit) && questionsFromPermit.length > 0) {
        setQuestions(
          questionsFromPermit.map((q) => ({
            question: q.question || "",
            photo_required: !!q.photo_required,
            options: (q.options || []).map((opt) => ({
              value: opt.value || "",
              submission: opt.submission || "P",
            })),
          }))
        );
      }
    }
  }, [initialFromPermit, checklist]);

  const selectedFlatObj = flats.find(
    (f) => String(f.id) === String(selectedFlat)
  );

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState("");
  const [selectedRooms, setSelectedRooms] = useState([]);
  const [showRoomsModal, setShowRoomsModal] = useState(false);

  // NEW: Function to fetch nested project data
  const fetchNestedProjectData = async (projectId) => {
    try {
      console.log("🏗️ Fetching nested project data for projectId:", projectId);

      const response = await axios.get(
        // `https://konstruct.world/projects/projects/${projectId}/nested/`,
        `http://localhost:8002/api/projects/${projectId}/nested/`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("🏗️ Nested API Response:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Error fetching nested project data:", error);
      throw error;
    }
  };

  // NEW: Function to process nested data into the existing format
  const processNestedData = (nestedData) => {
    console.log("🔄 Processing nested data:", nestedData);

    // Extract buildings from nested structure
    const processedBuildings = (nestedData.buildings || []).map(building => ({
      id: building.id,
      name: building.name,
      levels: building.levels || []
    }));

    console.log("🏢 Processed buildings:", processedBuildings);
    return processedBuildings;
  };

  // Remove a question (ChecklistItem)
  const handleRemoveQuestion = async (qIdx, questionId) => {
    console.log("🗑️ Attempting to delete question:", { qIdx, questionId });

    if (questionId) {
      try {
        if (selectedRooms.length > 0) {
          const confirmDelete = window.confirm(
            "This will delete the question from ALL room checklists. Continue?"
          );
          if (!confirmDelete) return;
        }

        console.log(
          // `🗑️ DELETE URL: https://konstruct.world/checklists/items/${questionId}/`
          `🗑️ DELETE URL: http://localhost:8001/api/items/${questionId}/`
        );
        console.log("Rooms data:", rooms);


        await checklistInstance.delete(
          `/items/${questionId}/`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
              "Content-Type": "application/json",
            },
          }
        );
        console.log("✅ Question deleted successfully");
        showToast("Question deleted successfully!");
      } catch (err) {
        console.error("❌ Delete question error:", err);
        console.error("❌ Error response:", err.response?.data);
        showToast("Failed to delete question", "error");
        return;
      }
    } else {
      console.log("🗑️ No question ID provided, only removing from UI");
    }
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx));
  };

  // Remove an option (ChecklistItemOption)
  const handleRemoveOption = async (qIdx, optIdx, optionId) => {
    console.log("🗑️ Attempting to delete option:", { qIdx, optIdx, optionId });

    if (optionId) {
      try {
        console.log(
          // `🗑️ DELETE URL: https://konstruct.world/checklists/options/${optionId}/`
          `🗑️ DELETE URL: http://localhost:8001/api/options/${optionId}/`
        );

        await checklistInstance.delete(
          `/options/${optionId}/`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
              "Content-Type": "application/json",
            },
          }
        );
        console.log("✅ Option deleted successfully");
        showToast("Option deleted successfully!");
      } catch (err) {
        console.error("❌ Delete option error:", err);
        console.error("❌ Error response:", err.response?.data);
        showToast("Failed to delete option", "error");
        return;
      }
    } else {
      console.log("🗑️ No option ID provided, only removing from UI");
    }
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIdx].options = updated[qIdx].options.filter(
        (_, i) => i !== optIdx
      );
      return updated;
    });
  };

  // useEffect for checklist data initialization
  useEffect(() => {
    if (checklist) {
      setProjectId(checklist.project || "");
      setChecklistName(checklist.name || "");
      setCategory(checklist.category || "");
      setCat1(checklist.CategoryLevel1 || "");
      setCat2(checklist.CategoryLevel2 || "");
      setCat3(checklist.CategoryLevel3 || "");
      setCat4(checklist.CategoryLevel4 || "");
      setCat5(checklist.CategoryLevel5 || "");
      setCat6(checklist.CategoryLevel6 || "");
      setQuestions(
        checklist.questions || [
          { question: "", options: [], photo_required: false },
        ]
      );
      setSelectedBuilding(checklist.building || "");
      setSelectedLevel(checklist.level || "");
      setSelectedZone(checklist.zone || "");
      setSelectedFlat(checklist.flat || "");
      setSelectedPurpose(checklist.purpose || "");
      setSelectedPhase(checklist.phase || "");
      setSelectedStage(checklist.stage || "");
    }
  }, [checklist]);

  // useEffect for category tree
  useEffect(() => {
    if (!projectId) {
      setCategoryTree([]);
      setCategory("");
      setCat1("");
      setCat2("");
      setCat3("");
      setCat4("");
      setCat5("");
      setCat6("");
      return;
    }
    getCategoryTreeByProject(projectId)
      .then((res) => setCategoryTree(res.data || []))
      .catch(() => {
        setCategoryTree([]);
        showToast("Failed to load categories", "error");
      });
  }, [projectId]);

  // UPDATED: Main useEffect for project data fetching
  useEffect(() => {
    console.log("🔥 useEffect triggered with projectId:", projectId);

    if (!projectId) {
      console.log("🔥 Early return - no projectId");
      setBuildings([]);
      setLevels([]);
      setZones([]);
      setSubzones([]);
      setFlats([]);
      setPurposes([]);
      setPhases([]);
      setStages([]);
      setRooms([]);
      setSelectedBuilding("");
      setSelectedLevel("");
      setSelectedZone("");
      setSelectedSubzone("");
      setSelectedFlat("");
      setSelectedPurpose("");
      setSelectedPhase("");
      setSelectedStage("");
      setSelectedRoom("");
      return;
    }

    // UPDATED: Use new nested API instead of allinfobuildingtoflat
    fetchNestedProjectData(projectId)
      .then((nestedData) => {
        console.log("🏗️ Nested data received:", nestedData);
        const processedBuildings = processNestedData(nestedData);
        setBuildings(processedBuildings);
      })
      .catch((error) => {
        console.error("❌ Failed to load nested project data:", error);
        showToast("Failed to load buildings", "error");
        setBuildings([]);
      });

    // Fetch purposes
    axios
      .get(
        `http://127.0.0.1:8002/api/purpose/get-purpose-details-by-project-id/${projectId}/`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
            "Content-Type": "application/json",
          },
        }
      )
      .then((res) => {
        console.log("🚨 PURPOSES API RAW RESPONSE:", res.data);
        const purposesData = Array.isArray(res.data) ? res.data : [];
        setPurposes(purposesData);
      })
      .catch((error) => {
        console.error("❌ PURPOSES API ERROR:", error);
        showToast("Failed to load purposes", "error");
        setPurposes([]);
      });

    // Fetch rooms
    axios.get(
      // `https://konstruct.world/projects/rooms/by_project/?project_id=${projectId}`,
      `http://localhost:8002/api/rooms/by_project/?project_id=${projectId}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
          "Content-Type": "application/json",
        },
      }
    )
      .then((res) => {
        console.log("🏠 Rooms API Response:", res.data);
        setRooms(Array.isArray(res.data) ? res.data : []);
      })
      .catch((error) => {
        console.error("🏠 Rooms API Error:", error);
        showToast("Failed to load rooms", "error");
        setRooms([]);
      });
    console.log("Rooms data:", rooms);


    // Reset other states
    setLevels([]);
    setZones([]);
    setSubzones([]);
    setFlats([]);
    setPhases([]);
    setStages([]);
    setSelectedBuilding("");
    setSelectedLevel("");
    setSelectedZone("");
    setSelectedSubzone("");
    setSelectedFlat("");
    setSelectedPurpose("");
    setSelectedPhase("");
    setSelectedStage("");
  }, [projectId]);
  console.log("Rooms data:", rooms);


  // UPDATED: useEffect for building selection
  // useEffect(() => {
  //   if (!selectedBuilding) {
  //     setLevels([]);
  //     setZones([]);
  //     setSubzones([]);
  //     setFlats([]);
  //     setSelectedLevel("");
  //     setSelectedZone("");
  //     setSelectedSubzone("");
  //     setSelectedFlat("");
  //     return;
  //   }

  //   const building = buildings.find((x) => String(x.id) === String(selectedBuilding));
  //   const buildingLevels = building?.levels || [];
  //   setLevels(buildingLevels);
  //   setSelectedLevel("");
  //   setSelectedZone("");
  //   setSelectedSubzone("");
  //   setSelectedFlat("");
  //   console.log("🏢 Levels for building", selectedBuilding, buildingLevels);
  // }, [selectedBuilding, buildings]);
  // console.log("Rooms data:", rooms);
  useEffect(() => {
    if (!selectedBuilding) {
      setLevels([]);
      setSelectedLevel("");
      setZones([]);
      setSelectedZone("");
      setSubzones([]);
      setSelectedSubzone("");
      setFlats([]);
      setSelectedFlat("");
      return;
    }
    const building = buildings.find((x) => String(x.id) === String(selectedBuilding));
    const buildingLevels = building?.levels || [];
    setLevels(buildingLevels);
    // Reset just the children!
    setSelectedLevel("");
    setZones([]);
    setSelectedZone("");
    setSubzones([]);
    setSelectedSubzone("");
    setFlats([]);
    setSelectedFlat("");
  }, [selectedBuilding, buildings]);


  // UPDATED: useEffect for level selection
  // useEffect(() => {
  //   if (!selectedLevel) {
  //     setZones([]);
  //     setSubzones([]);
  //     setFlats([]);
  //     setSelectedZone("");
  //     setSelectedSubzone("");
  //     setSelectedFlat("");
  //     return;
  //   }
  //  useEffect(() => {
  //   if (!selectedLevel) {
  //     setZones([]);
  //     setSubzones([]);
  //     setFlats([]);
  //     setSelectedZone("");
  //     setSelectedSubzone("");
  //     setSelectedFlat("");  // Only reset flat if parent is changed
  //     return;
  //   }

  //     const level = levels.find((x) => String(x.id) === String(selectedLevel));
  //     const levelZones = level?.zones || [];
  //     const levelFlats = level?.flats || [];

  //     setZones(levelZones);
  //     setFlats(levelFlats); // Set flats that are directly at level
  //     setSelectedZone("");
  //     setSelectedSubzone("");
  //     setSelectedFlat("");

  //     console.log("🏗️ Level data:", {
  //       selectedLevel,
  //       zones: levelZones,
  //       flatsAtLevel: levelFlats
  //     });
  //   }, [selectedLevel, levels]);

  useEffect(() => {
    if (!selectedLevel) {
      setZones([]);
      setSubzones([]);
      setFlats([]);
      setSelectedZone("");
      setSelectedSubzone("");
      setSelectedFlat("");
      return;
    }
    const level = levels.find(l => String(l.id) === String(selectedLevel));
    setZones(level?.zones || []);
    setFlats(level?.flats || []); // Level flats always visible initially
    setSelectedZone("");
    setSelectedSubzone("");
    setSelectedFlat("");
  }, [selectedLevel, levels]);


  // UPDATED: useEffect for zone selection
  // useEffect(() => {
  //   if (!selectedZone) {
  //     setSubzones([]);
  //     // Keep level flats if no zone is selected
  //     const level = levels.find((x) => String(x.id) === String(selectedLevel));
  //     setFlats(level?.flats || []);
  //     setSelectedSubzone("");
  //     setSelectedFlat("");
  //     return;
  //   }

  //   const zone = zones.find((x) => String(x.id) === String(selectedZone));
  //   const zoneSubzones = zone?.subzones || [];
  //   const zoneFlats = zone?.flats || [];

  //   setSubzones(zoneSubzones);
  //   setFlats(zoneFlats); // Set flats that are directly at zone
  //   setSelectedSubzone("");
  //   setSelectedFlat("");

  //   console.log("🎯 Zone data:", {
  //     selectedZone,
  //     subzones: zoneSubzones,
  //     flatsAtZone: zoneFlats
  //   });
  // }, [selectedZone, zones, selectedLevel, levels]);
  useEffect(() => {
    if (!selectedZone) {
      // If no zone, always fallback to level flats
      const level = levels.find(l => String(l.id) === String(selectedLevel));
      setFlats(level?.flats || []);
      setSubzones([]);
      setSelectedSubzone("");
      setSelectedFlat("");
      return;
    }
    const zone = zones.find(z => String(z.id) === String(selectedZone));
    setSubzones(zone?.subzones || []);
    // If zone flats exist, use them, else fallback to level flats
    setFlats(zone?.flats?.length ? zone.flats : (levels.find(l => String(l.id) === String(selectedLevel))?.flats || []));
    setSelectedSubzone("");
    setSelectedFlat("");
  }, [selectedZone, zones, selectedLevel, levels]);


  // NEW: useEffect for subzone selection
  // useEffect(() => {
  //   if (!selectedSubzone) {
  //     // Keep zone flats if no subzone is selected
  //     const zone = zones.find((x) => String(x.id) === String(selectedZone));
  //     setFlats(zone?.flats || []);
  //     setSelectedFlat("");
  //     return;
  //   }

  //   const subzone = subzones.find((x) => String(x.id) === String(selectedSubzone));
  //   const subzoneFlats = subzone?.flats || [];

  //   setFlats(subzoneFlats); // Set flats that are at subzone
  //   setSelectedFlat("");

  //   console.log("🎪 Subzone data:", {
  //     selectedSubzone,
  //     flatsAtSubzone: subzoneFlats
  //   });
  // }, [selectedSubzone, subzones, selectedZone, zones]);
  useEffect(() => {
    if (!selectedSubzone) {
      // If no subzone, fallback to zone flats, or if empty, fallback to level flats
      const zone = zones.find(z => String(z.id) === String(selectedZone));
      if (zone?.flats?.length) {
        setFlats(zone.flats);
      } else {
        const level = levels.find(l => String(l.id) === String(selectedLevel));
        setFlats(level?.flats || []);
      }
      setSelectedFlat("");
      return;
    }
    const subzone = subzones.find(sz => String(sz.id) === String(selectedSubzone));
    // If subzone flats exist, use them, else fallback to zone or level
    if (subzone?.flats?.length) {
      setFlats(subzone.flats);
    } else {
      const zone = zones.find(z => String(z.id) === String(selectedZone));
      if (zone?.flats?.length) {
        setFlats(zone.flats);
      } else {
        const level = levels.find(l => String(l.id) === String(selectedLevel));
        setFlats(level?.flats || []);
      }
    }
    setSelectedFlat("");
  }, [selectedSubzone, subzones, selectedZone, zones, selectedLevel, levels]);


  // useEffect for edit mode data loading
  useEffect(() => {
    if (isEdit && checklist?.id) {
      const fetchChecklistDetails = async () => {
        try {
          const response = await getChecklistById(checklist.id);
          const checklistData = response.data;

          setChecklistName(checklistData.name || "");
          setSkipInitializer(checklistData.not_initialized || false);
          setProjectId(checklistData.project_id || "");

          setTimeout(() => {
            setSelectedPurpose(checklistData.purpose_id || "");
            setSelectedPhase(checklistData.phase_id || "");
            setSelectedStage(checklistData.stage_id || "");
            setCategory(checklistData.category || "");
            setCat1(checklistData.category_level1 || "");
            setCat2(checklistData.category_level2 || "");
            setCat3(checklistData.category_level3 || "");
            setCat4(checklistData.category_level4 || "");
            setCat5(checklistData.category_level5 || "");
            setCat6(checklistData.category_level6 || "");
            setSelectedBuilding(checklistData.building_id || "");
            setSelectedZone(checklistData.zone_id || "");
            setSelectedFlat(checklistData.flat_id || "");
            setSelectedRooms(
              checklistData.rooms && checklistData.rooms.length > 0
                ? checklistData.rooms.map((r) =>
                  typeof r === "object" ? r.id : r
                )
                : []
            );
          }, 500);

          if (checklistData.items && checklistData.items.length > 0) {
            const formattedQuestions = checklistData.items.map((item) => ({
              id: item.id,
              question: item.title,
              options: item.options
                ? item.options.map((opt) => ({
                  id: opt.id,
                  value: opt.name,
                  submission: opt.choice,
                }))
                : [],
              photo_required: item.photo_required || false,
            }));
            setQuestions(formattedQuestions);
          }
        } catch (error) {
          showToast("Failed to load checklist details", "error");
        }
      };

      fetchChecklistDetails();
    }
  }, [isEdit, checklist?.id]);

  // useEffect for purpose/phase/stage relationships
  useEffect(() => {
    if (!selectedPurpose) {
      setPhases([]);
      setStages([]);
      setSelectedPhase("");
      setSelectedStage("");
      return;
    }
    getPhaseByPurposeId(selectedPurpose)
      .then((res) => setPhases(res.data || []))
      .catch(() => {
        showToast("Failed to load phases", "error");
        setPhases([]);
      });
    setStages([]);
    setSelectedPhase("");
    setSelectedStage("");
  }, [selectedPurpose]);

  useEffect(() => {
    if (!selectedPhase) {
      setStages([]);
      setSelectedStage("");
      return;
    }
    GetstagebyPhaseid(selectedPhase)
      .then((res) => setStages(res.data || []))
      .catch(() => {
        showToast("Failed to load stages");
        setStages([]);
      });
    setSelectedStage("");
  }, [selectedPhase]);

  // Helper functions for questions and options
  const handleQuestionOptionAdd = (qIdx) => {
    setQuestions((prev) => {
      const updated = [...prev];
      if (!updated[qIdx].options) {
        updated[qIdx].options = [];
      }
      updated[qIdx].options.push({ value: "", submission: "P" });
      return updated;
    });
  };

  const handleQuestionOptionChange = (qIdx, key, value, optIdx) => {
    setQuestions((prev) => {
      const updated = [...prev];
      if (!updated[qIdx].options) {
        updated[qIdx].options = [];
      }
      if (!updated[qIdx].options[optIdx]) {
        updated[qIdx].options[optIdx] = { value: "", submission: "P" };
      }
      updated[qIdx].options[optIdx][key] = value;
      return updated;
    });
  };

  const handleQuestionOptionRemove = (qIdx, optIdx) => {
    setQuestions((prev) => {
      const updated = [...prev];
      if (updated[qIdx].options && updated[qIdx].options.length > optIdx) {
        updated[qIdx].options = updated[qIdx].options.filter(
          (_, idx) => idx !== optIdx
        );
      }
      return updated;
    });
  };

  const handleAddMoreQuestions = () => {
    const toAdd = [];
    for (let i = 0; i < numOfQuestions; i++) {
      toAdd.push({
        question: "",
        options: [],
        photo_required: false,
      });
    }
    setQuestions([...questions, ...toAdd]);
  };

  // Category helper functions
  const getLevelOptions = (levelKey) => {
    if (levelKey === 1) {
      return categoryTree;
    }
    if (levelKey === 2 && category) {
      return (
        categoryTree.find((cat) => String(cat.id) === String(category))
          ?.level1 || []
      );
    }
    if (levelKey === 3 && cat1) {
      const catObj = categoryTree.find(
        (cat) => String(cat.id) === String(category)
      );
      return (
        catObj?.level1.find((l1) => String(l1.id) === String(cat1))?.level2 ||
        []
      );
    }
    if (levelKey === 4 && cat2) {
      const catObj = categoryTree.find(
        (cat) => String(cat.id) === String(category)
      );
      const cat1Obj = catObj?.level1.find(
        (l1) => String(l1.id) === String(cat1)
      );
      return (
        cat1Obj?.level2.find((l2) => String(l2.id) === String(cat2))?.level3 ||
        []
      );
    }
    if (levelKey === 5 && cat3) {
      const catObj = categoryTree.find(
        (cat) => String(cat.id) === String(category)
      );
      const cat1Obj = catObj?.level1.find(
        (l1) => String(l1.id) === String(cat1)
      );
      const cat2Obj = cat1Obj?.level2.find(
        (l2) => String(l2.id) === String(cat2)
      );
      return (
        cat2Obj?.level3.find((l3) => String(l3.id) === String(cat3))?.level4 ||
        []
      );
    }
    if (levelKey === 6 && cat4) {
      const catObj = categoryTree.find(
        (cat) => String(cat.id) === String(category)
      );
      const cat1Obj = catObj?.level1.find(
        (l1) => String(l1.id) === String(cat1)
      );
      const cat2Obj = cat1Obj?.level2.find(
        (l2) => String(l2.id) === String(cat2)
      );
      const cat3Obj = cat2Obj?.level3.find(
        (l3) => String(l3.id) === String(cat3)
      );
      return (
        cat3Obj?.level4.find((l4) => String(l4.id) === String(cat4))?.level5 ||
        []
      );
    }
    return [];
  };

  const handleCategoryChange = (e) => {
    setCategory(e.target.value);
    setCat1("");
    setCat2("");
    setCat3("");
    setCat4("");
    setCat5("");
    setCat6("");
  };

  const handleCat1Change = (e) => {
    setCat1(e.target.value);
    setCat2("");
    setCat3("");
    setCat4("");
    setCat5("");
    setCat6("");
  };

  const handleCat2Change = (e) => {
    setCat2(e.target.value);
    setCat3("");
    setCat4("");
    setCat5("");
    setCat6("");
  };

  const handleCat3Change = (e) => {
    setCat3(e.target.value);
    setCat4("");
    setCat5("");
    setCat6("");
  };

  const handleCat4Change = (e) => {
    setCat4(e.target.value);
    setCat5("");
    setCat6("");
  };

  const handleCat5Change = (e) => {
    setCat5(e.target.value);
    setCat6("");
  };

  const handleCat6Change = (e) => {
    setCat6(e.target.value);
  };

  // Room selection handlers
  const handleRoomSelection = (roomId, isSelected) => {
    if (isSelected) {
      setSelectedRooms([...selectedRooms, roomId]);
    } else {
      setSelectedRooms(selectedRooms.filter((id) => id !== roomId));
    }
  };

  const handleSelectAllRooms = () => {
    setSelectedRooms(rooms.map((room) => room.id));
  };

  const handleClearAllRooms = () => {
    setSelectedRooms([]);
  };

  // User data initialization
  useEffect(() => {
    const userString = localStorage.getItem("USER_DATA");
    if (userString && userString !== "undefined") {
      const parsedUserData = JSON.parse(userString);
      setUserData(parsedUserData);
    }
  }, []);

  // Main create/update checklist function
  const handleCreateChecklist = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!checklistName.trim()) {
      setIsSubmitting(false);
      return showToast("Checklist name required!");
    }
    if (!projectId || projectId === "") {
      setIsSubmitting(false);
      return showToast("Select a project");
    }
    if (!selectedPurpose || selectedPurpose === "") {
      setIsSubmitting(false);
      return showToast("Select a purpose");
    }
    if (!category || category === "") {
      setIsSubmitting(false);
      return showToast("Select a category");
    }
    if (!questions.length) {
      setIsSubmitting(false);
      return showToast("Add at least one question");
    }

    // Room validation
    if (rooms.length > 0 && selectedRooms.length === 0) {
      const shouldProceed = window.confirm(
        "Rooms are available but none selected. This will create a single checklist without room assignment. Do you want to continue?"
      );
      if (!shouldProceed) {
        setIsSubmitting(false);
        return;
      }
    }

    const parsedProjectId = parseInt(projectId);
    const parsedPurposeId = parseInt(selectedPurpose);
    const parsedCategoryId = parseInt(category);

    if (isNaN(parsedProjectId)) {
      setIsSubmitting(false);
      return showToast("Invalid project selected");
    }
    if (isNaN(parsedPurposeId)) {
      setIsSubmitting(false);
      return showToast("Invalid purpose selected");
    }
    if (isNaN(parsedCategoryId)) {
      setIsSubmitting(false);
      return showToast("Invalid category selected");
    }

    const checklistPayload = {
      name: checklistName,
      project_id: parsedProjectId,
      purpose_id: parsedPurposeId,
      phase_id:
        selectedPhase && selectedPhase !== "" ? parseInt(selectedPhase) : null,
      stage_id:
        selectedStage && selectedStage !== "" ? parseInt(selectedStage) : null,
      category: parsedCategoryId,
      category_level1: cat1 && cat1 !== "" ? parseInt(cat1) : null,
      category_level2: cat2 && cat2 !== "" ? parseInt(cat2) : null,
      category_level3: cat3 && cat3 !== "" ? parseInt(cat3) : null,
      category_level4: cat4 && cat4 !== "" ? parseInt(cat4) : null,
      category_level5: cat5 && cat5 !== "" ? parseInt(cat5) : null,
      category_level6: cat6 && cat6 !== "" ? parseInt(cat6) : null,
      building_id:
        selectedBuilding && selectedBuilding !== ""
          ? parseInt(selectedBuilding)
          : null,
      zone_id:
        selectedZone && selectedZone !== "" ? parseInt(selectedZone) : null,
      subzone_id:
        selectedSubzone && selectedSubzone !== "" ? parseInt(selectedSubzone) : null, // NEW: Added subzone support
      flat_id:
        selectedFlat && selectedFlat !== "" ? parseInt(selectedFlat) : null,
      remarks: "",
      not_initialized: skipInitializer,
    };

    console.log("=== CHECKLIST CREATION DEBUG ===");
    console.log("isEdit:", isEdit);
    console.log("checklistPayload:", checklistPayload);

    try {
      let checklistRes;
      let checklistId;

      if (isEdit && checklist?.id) {
        if (selectedRooms.length > 0) {
          console.log("🔄 BULK UPDATE MODE - Delete + Recreate");

          try {
            await axios.delete(
              // `https://konstruct.world/checklists/checklists/${checklist.id}/`,
              `http://localhost:8001/api/checklists/${checklist.id}/`,
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
                  "Content-Type": "application/json",
                },
              }
            );
            console.log("✅ Old checklist deleted successfully");
          } catch (deleteError) {
            console.error("❌ Delete error:", deleteError);
            showToast("Failed to delete old checklist", "error");
            setIsSubmitting(false);
            return;
          }

          const bulkPayload = {
            ...checklistPayload,
            description: checklistPayload.remarks || "Bulk checklist creation",
            created_by_id: userData.user_id,
            rooms: selectedRooms,
            items: questions.map((q) => ({
              title: q.question,
              description: q.question,
              status: "not_started",
              ignore_now: false,
              photo_required: q.photo_required || false,
              options: (q.options || [])
                .filter((opt) => opt.value && opt.value.trim() !== "")
                .map((opt) => ({
                  name: opt.value,
                  choice: opt.submission,
                })),
            })),
          };

          checklistRes = await checklistInstance.post(
            "/create/unit-chechklist/",
            bulkPayload,
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
                "Content-Type": "application/json",
              },
            }
          );

          showToast("Bulk checklist updated successfully!", "success");
        } else {
          console.log("🔄 SINGLE UPDATE MODE");
          checklistRes = await updateChecklistById(
            checklist.id,
            checklistPayload
          );
          checklistId = checklist.id;
          showToast("Checklist updated successfully!", "success");
        }
      } else {
        if (selectedRooms.length > 0) {
          console.log("🚀 BULK CREATION MODE - ROOMS SELECTED");
          const bulkPayload = {
            ...checklistPayload,
            description: checklistPayload.remarks || "Bulk checklist creation",
            created_by_id: userData.user_id,
            rooms: selectedRooms,
            items: questions.map((q) => ({
              title: q.question,
              description: q.question,
              status: "not_started",
              ignore_now: false,
              photo_required: q.photo_required || false,
              options: (q.options || [])
                .filter((opt) => opt.value && opt.value.trim() !== "")
                .map((opt) => ({
                  name: opt.value,
                  choice: opt.submission,
                })),
            })),
          };
          console.log("📦 Bulk Payload being sent:", bulkPayload);

          checklistRes = await checklistInstance.post(
            "/create/unit-chechklist/",
            bulkPayload,
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem("ACCESS_TOKEN")}`,
                "Content-Type": "application/json",
              },
            }
          );
          console.log("✅ Bulk API Response:", checklistRes.data);
          showToast(
            `Checklists created for selected rooms successfully! Created ${checklistRes.data.checklist_ids?.length || 0
            } checklists`,
            "success"
          );
        } else {
          console.log("🎯 SINGLE CREATION MODE - NO ROOMS");
          checklistRes = await createChecklist(checklistPayload);
          checklistId =
            checklistRes.data?.id ||
            checklistRes.data?.pk ||
            checklistRes.data?.ID;
          showToast("Checklist created successfully!", "success");
        }
      }

      if (
        checklistRes.status === 201 ||
        checklistRes.status === 200 ||
        checklistRes.data?.id ||
        checklistRes.data?.checklist_ids
      ) {
        console.log("🎉 SUCCESS CONDITION MET");

        if (selectedRooms.length === 0 && !isEdit) {
          for (let i = 0; i < questions.length; i++) {
            const q = questions[i];

            const itemRes = await createChecklistQuestion({
              checklist: checklistId,
              title: q.question,
              photo_required: q.photo_required || false,
              is_done: false,
            });

            const checklistItemId = itemRes.data?.id;

            if (checklistItemId && q.options?.length) {
              for (let option of q.options) {
                if (option.value && option.value.trim() !== "") {
                  await createChecklistItemOPTIONSS({
                    checklist_item: checklistItemId,
                    name: option.value,
                    choice: option.submission,
                  });
                }
              }
            }
          }
        }

        if (
          !isEdit &&
          onChecklistCreated &&
          typeof onChecklistCreated === "function"
        ) {
          if (selectedRooms.length > 0) {
            console.log("📤 Calling callback for BULK creation");
            const createdChecklistData = {
              ...checklistPayload,
              id: checklistRes.data?.checklist_ids?.[0] || null,
              project_id: parsedProjectId,
              category_id: parsedCategoryId,
              is_bulk: true,
              checklist_count: checklistRes.data?.checklist_ids?.length || 0,
            };
            console.log("📤 Bulk callback data:", createdChecklistData);
            onChecklistCreated(createdChecklistData);
          } else {
            const createdChecklistData = {
              ...checklistPayload,
              id: checklistId,
              project_id: parsedProjectId,
              category_id: parsedCategoryId,
            };
            console.log("📤 Single callback data:", createdChecklistData);
            onChecklistCreated(createdChecklistData);
          }
        }

        setShowForm(false);
      } else {
        console.error("Checklist creation failed:", checklistRes);
        showToast(
          checklistRes.data?.message || "Failed to create checklist",
          "error"
        );
      }
    } catch (error) {
      console.error("Error creating checklist:", error);

      if (error.response) {
        console.error("Error response:", error.response.data);
        const errorMessage =
          error.response.data?.message ||
          error.response.data?.detail ||
          `Server error: ${error.response.status}`;
        showToast(errorMessage, "error");
      } else {
        showToast(
          "Failed to create checklist and questions. Please try again.",
          "error"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bulk upload function
  const handleBulkUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const bulkQuestions = [];

        jsonData.forEach((row) => {
          const question = row["Question"] || row["question"] || "";
          const optionsString = row["Options"] || row["options"] || "";
          const photoRequired =
            row["PhotoRequired"] || row["photo_required"] || false;

          const options = [];
          if (optionsString) {
            const optionPairs = optionsString.split("|");
            optionPairs.forEach((pair) => {
              const match = pair.match(/^(.+)\(([PN])\)$/);
              if (match) {
                options.push({
                  value: match[1].trim(),
                  submission: match[2],
                });
              }
            });
          }

          if (question.trim()) {
            bulkQuestions.push({
              question: question.trim(),
              options: options,
              photo_required:
                photoRequired === true ||
                photoRequired === "true" ||
                photoRequired === "True",
            });
          }
        });

        if (bulkQuestions.length > 0) {
          setQuestions([...questions, ...bulkQuestions]);
          showToast(
            `${bulkQuestions.length} questions uploaded successfully!`,
            "success"
          );
        } else {
          showToast("No valid questions found in the file", "error");
        }

        event.target.value = "";
      } catch (error) {
        showToast("Error reading file. Please check the format.", "error");
      }
    };
    reader.readAsArrayBuffer(file);
  };
  // Utility outside your component
  function sortLevels(levels) {
    const floorRegex = /^Floor (\d+)$/i;
    const numbered = [];
    const nonNumbered = [];
    levels.forEach(level => {
      const match = floorRegex.exec(level.name);
      if (match) {
        numbered.push({ ...level, floorNumber: parseInt(match[1], 10) });
      } else {
        nonNumbered.push(level);
      }
    });
    numbered.sort((a, b) => a.floorNumber - b.floorNumber);
    nonNumbered.sort((a, b) => a.name.localeCompare(b.name));
    return [...numbered.map(({ floorNumber, ...l }) => l), ...nonNumbered];
  }


  return (
    <div className="flex min-h-screen" style={{ background: palette.bg }}>
      <div
        className="flex-1 p-4 lg:p-8 transition-all duration-300"
        style={{
          marginLeft: sidebarOpen ? 0 : 0,
        }}
      >
        <div
          className="w-full max-w-[1100px] mx-auto p-8 rounded-2xl shadow-md"
          style={{
            background: palette.card,
            color: palette.text,
            borderColor: palette.border,
          }}
        >
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-xl ${palette.primary}`}>
                  <svg
                    className="w-7 h-7 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5H7a2 2 0 00-2 2v6a2 2 0 002 2h6a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                    />
                  </svg>
                </div>
                <div>
                  <h1 className={`text-3xl font-bold ${palette.text}`}>
                    {isEdit ? "Edit Checklist" : "Create New Checklist"}
                  </h1>
                  <p className={`${palette.textSecondary} text-lg mt-1`}>
                    {isEdit
                      ? "Update checklist details and questions"
                      : "Build comprehensive checklists for your projects"}
                  </p>
                </div>
              </div>
              <button
                className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:scale-105 ${palette.secondary} flex items-center space-x-2`}
                onClick={() => setShowForm(false)}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                <span>Back</span>
              </button>
            </div>
          </div>

          {/* Template & Skip Initializer Controls */}
          <div className="mb-8 flex flex-col lg:flex-row gap-4">
            {/* Template Download */}
            <div
              className="flex-1 p-6 rounded-xl border-2 transition-all duration-300"
              style={{ borderColor: palette.border }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-full ${palette.info}`}>
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className={`${palette.text} font-bold text-xl`}>
                      Questions Template
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href =
                      'data:text/plain;charset=utf-8,Question,Options,PhotoRequired\n"What is the quality?","Good(P)|Bad(N)|Average(P)",false\n"Check alignment","Aligned(P)|Not Aligned(N)",true';
                    link.download = "questions_template.csv";
                    link.click();
                  }}
                  className={`px-6 py-3 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 flex items-center space-x-3 ${palette.info}`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Skip Initializer */}
            <div
              className={`flex-1 p-6 rounded-xl border-2 transition-all duration-300`}
              style={{ borderColor: palette.border }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-full ${palette.warning}`}>
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className={`${palette.text} font-bold text-xl`}>
                      Skip Initializer
                    </h3>
                  </div>
                </div>
                <button
                  className={`px-6 py-3 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 flex items-center space-x-3 ${skipInitializer ? palette.success : palette.warning
                    }`}
                  type="button"
                  onClick={() => setSkipInitializer(!skipInitializer)}
                >
                  {skipInitializer ? (
                    <>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span>✓ Enabled</span>
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                      <span>Enable</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Checklist Name Input */}
          <div className="mb-8">
            <label
              className={`block font-bold text-xl mb-3 ${palette.text} flex items-center space-x-3`}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <span>
                Checklist Name <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              type="text"
              className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium text-lg`}
              style={{ borderColor: palette.border }}
              placeholder="Enter a descriptive name for your checklist"
              value={checklistName}
              onChange={(e) => setChecklistName(e.target.value)}
              required
            />
          </div>

          {/* Show the checklist name as heading if filled */}
          {checklistName && (
            <div
              className={`mb-6 p-4 rounded-xl border-2 text-xl font-bold text-center ${palette.badge} ${palette.badgeText} border-current`}
            >
              📋 {checklistName}
            </div>
          )}

          {/* Flat name display */}
          {selectedFlatObj && (
            <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-100 to-indigo-100 border-2 border-blue-300 text-lg font-bold text-blue-800 text-center">
              🏠 Selected Flat: {selectedFlatObj.number}
            </div>
          )}

          {/* Project & Hierarchy Form */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Project Dropdown */}
            <div>
              <label
                className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H9m0 0H5m4 0V9a1 1 0 011-1h4a1 1 0 011 1v12"
                  />
                </svg>
                <span>
                  Project <span className="text-red-500">*</span>
                </span>
              </label>
              <select
                className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                style={{ borderColor: palette.border }}
                value={projectId}
                onChange={(e) => {
                  console.log("🎯 Project dropdown changed to:", e.target.value);
                  setProjectId(e.target.value);
                }}
              >
                <option value="">Select Project</option>
                {(Array.isArray(projectOptions) ? projectOptions : []).map(
                  (proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name}
                    </option>
                  )
                )}
              </select>
            </div>

            {/* Building Dropdown */}
            {buildings.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"
                    />
                  </svg>
                  <span>Tower / Building</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedBuilding}
                  onChange={(e) => {
                    setSelectedBuilding(e.target.value);
                    console.log("Building selected:", e.target.value);
                  }}
                >
                  <option value="">Select Building</option>
                  {(Array.isArray(buildings) ? buildings : []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}



            {/* Level Dropdown */}
            {levels.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16V4m0 0L3 8l4-4 4 4m-4-4v12"
                    />
                  </svg>
                  <span>Level</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedLevel}
                  onChange={(e) => {
                    setSelectedLevel(e.target.value);
                    console.log("Level selected:", e.target.value);
                  }}
                >
                  <option value="">Select Level</option>
                  {sortLevels(levels).map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
                {/* <select
  className="..."
  value={selectedLevel}
  onChange={(e) => setSelectedLevel(e.target.value)}
>
  <option value="">Select Level</option>
  {sortLevels(levels).map(l => (
    <option key={l.id} value={l.id}>{l.name}</option>
  ))}
</select> */}
              </div>
            )}

            {/* Zone Dropdown */}
            {zones.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  <span>Zone</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedZone}
                  onChange={(e) => {
                    setSelectedZone(e.target.value);
                    console.log("Zone selected:", e.target.value);
                  }}
                >
                  <option value="">Select Zone</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Subzone Dropdown */}
            {subzones.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                    />
                  </svg>
                  <span>Subzone</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedSubzone}
                  onChange={(e) => {
                    setSelectedSubzone(e.target.value);
                    console.log("Subzone selected:", e.target.value);
                  }}
                >
                  <option value="">Select Subzone</option>
                  {subzones.map((sz) => (
                    <option key={sz.id} value={sz.id}>
                      {sz.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Flat Dropdown */}
            {/* {flats.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2v0a2 2 0 012-2h.621a2 2 0 011.414.586L9.5 6A2 2 0 0010.914 6.5H19a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
                    />
                  </svg>
                  <span>Unit / Flat</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedFlat}
                  onChange={(e) => setSelectedFlat(e.target.value)}
                >
                  <option value="">Select Flat</option>
                  {flats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.number}
                    </option>
                  ))}
                </select>
              </div>
            )} */}

            {flats.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 21v-4a2 2 0 012-2h4a2 2 0 012 2v4"
                    />
                  </svg>
                  <span>Flat</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} ${palette.border} font-medium`}
                  value={selectedFlat}
                  onChange={(e) => {
                    setSelectedFlat(e.target.value);
                    console.log("Flat selected:", e.target.value);
                  }}
                >
                  <option value="">Select Flat</option>
                  {flats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.number}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Purpose Dropdown */}
            <div>
              <label
                className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
                <span>
                  Purpose <span className="text-red-500">*</span>
                </span>
              </label>
              {/* <select
                className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                style={{ borderColor: palette.border }}
                value={selectedPurpose}
                onChange={(e) => setSelectedPurpose(e.target.value)}
              >
                <option value="">Select Purpose</option>
                {purposes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.purpose}
                  </option>
                ))}
              </select> */}
              <select
                className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} ${palette.border} font-medium`}
                value={selectedPurpose}
                onChange={(e) => setSelectedPurpose(e.target.value)}
              >
                <option value="">Select Purpose</option>
                {purposes.map((p) => {
                  // ✅ ROBUST RENDERING LOGIC
                  const purposeName =
                    p.name?.purpose?.name || p.name?.name || `Purpose ${p.id}`;

                  console.log("🎯 Rendering Purpose:", p);
                  console.log("🎯 Purpose ID:", p.id);
                  console.log("🎯 Resolved Purpose Name:", purposeName);

                  return (
                    <option key={p.id} value={p.id}>
                      {purposeName}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Phase Dropdown */}
            {phases.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  <span>Phase
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                {/* <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedPhase}
                  onChange={(e) => setSelectedPhase(e.target.value)}
                >
                  <option value="">Select Phase</option>
                  {phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.phase}
                    </option>
                  ))}
                </select> */}
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 font-medium`}
                  style={{
                    background: palette.selectBg,
                    color: palette.selectText,
                    borderColor: palette.selectText
                  }}
                  value={selectedPhase}
                  onChange={(e) => setSelectedPhase(e.target.value)}
                >
                  <option value="">Select Phase

                  </option>
                  {phases.map((ph) => (
                    <option key={ph.id} value={ph.id}>
                      {ph.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Stage Dropdown */}
            {stages.length > 0 && (
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text} flex items-center space-x-3`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <span>Stage<span className="text-red-500">*</span></span>
                </label>
                {/* <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={selectedStage}
                  onChange={(e) => setSelectedStage(e.target.value)}
                >
                  <option value="">Select Stage</option>
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.stage}
                    </option>
                  ))}
                </select> */}

                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 font-medium`}
                  style={{
                    background: palette.selectBg,
                    color: palette.selectText,
                    borderColor: palette.selectBg
                  }}
                  value={selectedStage}
                  onChange={(e) => setSelectedStage(e.target.value)}
                >
                  <option value="">Select Stage</option>
                  {stages.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Category Section */}
          <div className="mb-8">
            <div className="mb-6">
              <h2 className={`text-2xl font-bold ${palette.text} mb-4 flex items-center space-x-3`}>
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
                <span>
                  Category Selection <span className="text-red-500">*</span>
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {/* Category Level 0 */}
              <div>
                <label
                  className={`block text-lg font-semibold mb-3 ${palette.text}`}
                >
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                  style={{ borderColor: palette.border }}
                  value={category}
                  onChange={handleCategoryChange}
                >
                  <option value="">Select Category</option>
                  {getLevelOptions(1).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category Level 1 */}
              {getLevelOptions(2).length > 0 && (
                <div>
                  <label
                    className={`block text-lg font-semibold mb-3 ${palette.text}`}
                  >
                    Category Level 1
                  </label>
                  <select
                    className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                    style={{ borderColor: palette.border }}
                    value={cat1}
                    onChange={handleCat1Change}
                  >
                    <option value="">Select Level 1</option>
                    {getLevelOptions(2).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Level 2 */}
              {getLevelOptions(3).length > 0 && (
                <div>
                  <label
                    className={`block text-lg font-semibold mb-3 ${palette.text}`}
                  >
                    Category Level 2
                  </label>
                  <select
                    className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                    style={{ borderColor: palette.border }}
                    value={cat2}
                    onChange={handleCat2Change}
                  >
                    <option value="">Select Level 2</option>
                    {getLevelOptions(3).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Level 3 */}
              {getLevelOptions(4).length > 0 && (
                <div>
                  <label
                    className={`block text-lg font-semibold mb-3 ${palette.text}`}
                  >
                    Category Level 3
                  </label>
                  <select
                    className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                    style={{ borderColor: palette.border }}
                    value={cat3}
                    onChange={handleCat3Change}
                  >
                    <option value="">Select Level 3</option>
                    {getLevelOptions(4).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Level 4 */}
              {getLevelOptions(5).length > 0 && (
                <div>
                  <label
                    className={`block text-lg font-semibold mb-3 ${palette.text}`}
                  >
                    Category Level 4
                  </label>
                  <select
                    className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                    style={{ borderColor: palette.border }}
                    value={cat4}
                    onChange={handleCat4Change}
                  >
                    <option value="">Select Level 4</option>
                    {getLevelOptions(5).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Level 5 */}
              {getLevelOptions(6).length > 0 && (
                <div>
                  <label
                    className={`block text-lg font-semibold mb-3 ${palette.text}`}
                  >
                    Category Level 5
                  </label>
                  <select
                    className={`w-full p-4 border-2 rounded-xl transition-all duration-300 focus:ring-4 ${palette.selectBg} ${palette.selectText} font-medium`}
                    style={{ borderColor: palette.border }}
                    value={cat5}
                    onChange={handleCat5Change}
                  >
                    <option value="">Select Level 5</option>
                    {getLevelOptions(6).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Room Selection Section */}
          {rooms.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-2xl font-bold ${palette.text} flex items-center space-x-3`}>
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2v0a2 2 0 012-2h.621a2 2 0 011.414.586L9.5 6A2 2 0 0010.914 6.5H19a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
                    />
                  </svg>
                  <span>Room Selection ({selectedRooms.length} selected)</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowRoomsModal(true)}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:scale-105 ${palette.secondary} flex items-center space-x-2`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  <span>Select Rooms</span>
                </button>
              </div>

              {/* Room Display */}
              {selectedRooms.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {selectedRooms.map((roomId) => {
                    const room = rooms.find((r) => r.id === roomId);
                    return (
                      <span
                        key={roomId}
                        className={`px-3 py-1 rounded-full text-sm font-medium ${palette.badge} ${palette.badgeText} flex items-center space-x-2`}
                      >
                        <span>{room?.rooms || `Room ${roomId}`}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRooms(
                              selectedRooms.filter((id) => id !== roomId)
                            )
                          }
                          className="ml-1 hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Room Selection Modal */}
              {showRoomsModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                  <div
                    className="bg-white rounded-2xl p-6 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto"
                    style={{ background: palette.card }}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h3 className={`text-xl font-bold ${palette.text}`}>
                        Select Rooms
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowRoomsModal(false)}
                        className={`p-2 rounded-full ${palette.danger}`}
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>

                    <div className="flex gap-2 mb-4">
                      <button
                        type="button"
                        onClick={handleSelectAllRooms}
                        className={`px-4 py-2 rounded-lg ${palette.success} text-sm font-medium`}
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAllRooms}
                        className={`px-4 py-2 rounded-lg ${palette.warning} text-sm font-medium`}
                      >
                        Clear All
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {rooms.map((room) => (
                        <label
                          key={room.id}
                          className={`flex items-center space-x-3 p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 ${selectedRooms.includes(room.id)
                            ? `${palette.badge} border-current`
                            : `hover:bg-gray-50 ${palette.border}`
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedRooms.includes(room.id)}
                            onChange={(e) =>
                              handleRoomSelection(room.id, e.target.checked)
                            }
                            className="w-4 h-4 text-blue-600 rounded"
                          />
                          <span
                            className={`font-medium ${selectedRooms.includes(room.id)
                              ? palette.badgeText
                              : palette.text
                              }`}
                          >
                            {room.rooms}
                          </span>

                        </label>
                      ))}
                    </div>

                    <div className="flex justify-end mt-6">
                      <button
                        type="button"
                        onClick={() => setShowRoomsModal(false)}
                        className={`px-6 py-3 rounded-xl font-semibold ${palette.primary}`}
                      >
                        Done ({selectedRooms.length} selected)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}


          {/* {rooms.length > 0 && (
               <div>
                 <label
                   className={`block text-lg font-semibold mb-3 flex items-center space-x-3`}
                   style={{ color: palette.text }}
                 >
                   <svg
                     className="w-5 h-5"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                   >
                     <path
                       strokeLinecap="round"
                       strokeLinejoin="round"
                       strokeWidth={2}
                       d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
                     />
                   </svg>
                   <span>Rooms ({selectedRooms.length} selected)</span>
                 </label>
                 <button
                   type="button"
                   onClick={() => setShowRoomsModal(true)}
                   className={`w-full p-4 border-2 rounded-xl transition-all duration-300 hover:scale-105 font-medium text-left flex items-center justify-between`}
                   style={{
                     background: ORANGE,
                     color: "white",
                     borderColor: ORANGE
                   }}
                 >
                   <span>
                     {selectedRooms.length === 0
                       ? "Select Rooms"
                       : `${selectedRooms.length} room(s) selected`}
                   </span>
                   <svg
                     className="w-5 h-5"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                   >
                     <path
                       strokeLinecap="round"
                       strokeLinejoin="round"
                       strokeWidth={2}
                       d="M19 9l-7 7-7-7"
                     />
                   </svg>
                 </button>
               </div>
             )} */}

          {/* Questions Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-orange-500">
                  Questions
                </span>
                <span className="text-sm text-gray-900">
                  ({questions.length})
                </span>
              </div>

              <div className="flex items-center gap-3">
                {/* Bulk Upload */}
                <div className="relative">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleBulkUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-medium flex items-center gap-2"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    <span>Bulk Upload</span>
                  </button>
                </div>

                {/* Add Questions */}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={numOfQuestions}
                    onChange={(e) =>
                      setNumOfQuestions(parseInt(e.target.value) || 1)
                    }
                    className="h-9 w-14 rounded-xl border border-orange-200 bg-white text-center text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddMoreQuestions}
                    className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-medium flex items-center gap-2"
                  >
                    <MdAdd className="w-4 h-4" />
                    <span>Add Questions</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl border border-orange-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-900">
                      Question {qIdx + 1}
                    </span>

                    <div className="flex items-center gap-4">
                      {/* Photo Required Toggle */}
                      <label className="flex items-center gap-2 text-xs text-gray-600">
                        <input
                          type="checkbox"
                          checked={q.photo_required || false}
                          onChange={(e) => {
                            setQuestions((prev) => {
                              const updated = [...prev];
                              updated[qIdx].photo_required = e.target.checked;
                              return updated;
                            });
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <span>Photo Required</span>
                      </label>

                      {/* Delete Question */}
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(qIdx, q.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                      >
                        <MdDelete className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Question Input */}
                  <div className="mb-3">
                    <textarea
                      placeholder={`Enter question ${qIdx + 1}...`}
                      value={q.question}
                      onChange={(e) => {
                        setQuestions((prev) => {
                          const updated = [...prev];
                          updated[qIdx].question = e.target.value;
                          return updated;
                        });
                      }}
                      className="w-full min-h-[80px] resize-none rounded-xl border border-orange-200 bg-white p-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
                      rows={3}
                    />
                  </div>

                  {/* Options */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600">
                        Options ({(q.options || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuestionOptionAdd(qIdx)}
                        className="px-3 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        <MdAdd className="w-3.5 h-3.5" />
                        <span>Add Option</span>
                      </button>
                    </div>

                    {(q.options || []).length > 0 && (
                      <div className="space-y-2 border-l-2 border-orange-200 pl-3">
                        {(q.options || []).map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className="flex items-center gap-2"
                          >
                            <span className="w-5 text-xs font-semibold text-orange-600">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <input
                              type="text"
                              placeholder={`Option ${optIdx + 1}`}
                              value={opt.value || ""}
                              onChange={(e) =>
                                handleQuestionOptionChange(
                                  qIdx,
                                  "value",
                                  e.target.value,
                                  optIdx
                                )
                              }
                              className="flex-1 rounded-lg border border-orange-200 bg-white p-2 text-sm text-gray-900"
                            />
                            <select
                              value={opt.submission || "P"}
                              onChange={(e) =>
                                handleQuestionOptionChange(
                                  qIdx,
                                  "submission",
                                  e.target.value,
                                  optIdx
                                )
                              }
                              className="rounded-lg border border-orange-200 bg-white p-2 text-sm text-gray-900"
                            >
                              <option value="P">Pass (P)</option>
                              <option value="N">Fail (N)</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveOption(qIdx, optIdx, opt.id)
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                            >
                              <MdDelete className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={`px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 ${palette.secondary} flex items-center justify-center space-x-3`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span>Cancel</span>
            </button>

            <button
              type="button"
              onClick={handleCreateChecklist}
              disabled={isSubmitting ||
                !selectedPurpose ||
                !selectedPhase ||
                !selectedStage}
              className={`px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${palette.primary} flex items-center justify-center space-x-3`}
            >
              {isSubmitting ? (
                <>
                  <svg
                    className="w-5 h-5 animate-spin"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  <span>
                    {isEdit ? "Updating..." : "Creating..."}
                  </span>
                </>
              ) : (
                <>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>
                    {isEdit ? "Update Checklist" : "Create Checklist"}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Summary Card */}
          {(checklistName || selectedRooms.length > 0 || questions.length > 0) && (
            <div
              className={`mt-8 p-6 rounded-xl border-2 ${palette.card}`}
              style={{ borderColor: palette.border }}
            >
              <h3 className={`text-xl font-bold ${palette.text} mb-4 flex items-center space-x-3`}>
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span>Checklist Summary</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className={`text-3xl font-bold ${palette.text}`}>
                    {questions.length}
                  </div>
                  <div className={`text-sm ${palette.textSecondary}`}>
                    Questions
                  </div>
                </div>

                <div className="text-center">
                  <div className={`text-3xl font-bold ${palette.text}`}>
                    {questions.reduce((acc, q) => acc + (q.options?.length || 0), 0)}
                  </div>
                  <div className={`text-sm ${palette.textSecondary}`}>
                    Total Options
                  </div>
                </div>

                <div className="text-center">
                  <div className={`text-3xl font-bold ${palette.text}`}>
                    {selectedRooms.length || 1}
                  </div>
                  <div className={`text-sm ${palette.textSecondary}`}>
                    {selectedRooms.length > 0 ? "Room Checklists" : "Checklist"}
                  </div>
                </div>
              </div>

              {checklistName && (
                <div className="mt-4 text-center">
                  <span className={`text-lg font-medium ${palette.textSecondary}`}>
                    Creating: "{checklistName}"
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChecklistForm;


