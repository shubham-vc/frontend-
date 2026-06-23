export const permitsData = {
  "General Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P001",
      ref: "ADL-OH&S-SOP-04",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance).",
      "Notification to other likely affected contractor / personnel.",
      "All activities shall be carried out under proper supervision.",
      "Workers are fit to work and medically screened.",
      "Illumination of min 50LUX maintained at the work place.",
      "Safety and legal local norms strictly followed (Disturbance to local community).",
      "All power tools are inspected and tagged.",
      "Any unfavourable weather condition like heavy rain, wind / thunder.",
      "All electrically operated tools used with due care only by skilled workers with appropriate PPEs.",
      "Separate work permit obtained for Hot work, Height Work, Excavation, and confined space etc..",
      "Ventilation arrangements made to clear dust , foul smell etc",
      "Slip / trip / fall hazards at workplace is eliminated.",
      "Proper communication system in place to inform emergency situation to project manager / safety engineer.",
      "All emergency numbers displayed at site and known to night supervisor.",
      "Emergency vehicle and first- aider with first-aid facility available at site during night work.",
      "Mandatory and job specific PPEs are issued and usage ensured."
    ]
  },
  "Confined Space Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P002",
      ref: "ADL-OH&S-SOP-05",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Notification to other likely affected contractor / personnel.",
      "Escape routes to be provided and kept clear.",
      "The vessel / equipment /Space been cleaned, purged, isolated",
      "All electrical / air/ hydraulic equipment / drives been disconnected and checked.",
      "The gate watcher / constant supervisor at the place (gate) at all time.",
      "Rescue team equipped with emergency rescue devices like life line, ladder, rescue stature etc… put on standby",
      "24V hand lamp been provided.",
      "Exhaust / fresh - air - flow fan been provided.",
      "Tanks/ confined space well ventilated for about 6 - 7hrs before entry of person.",
      "Appropriate PPE's provided to the all workers.",
      "Isolation of energy sources (LOTO)"
    ],
    testRequired: [
      { id: 1, gas: "Exposivity", limit: "1% LEL" },
      { id: 2, gas: "Carbon Monoxide (CO)", limit: "50ppm Max" },
      { id: 3, gas: "Oxygen (O₂)", limit: "19.5 - 21 %" },
      { id: 4, gas: "Carbon Dioxide", limit: "1200ppm Max" },
      { id: 5, gas: "Others (H₂S)", limit: "10ppm Max" },
      { id: 6, gas: "Temperature", limit: "" }
    ]
  },
  "Blasting Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P003",
      ref: "ADL-OH&S-SOP-06",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
        questions: [
      "Explosive have been stored in approved magazines.",
      "Head counts matched after crosschecking with respective access controller",
      "Isolation device removed & re-energization done: (Yes/No/NA)",
      "Suitable warning boards displayed at site.",
      "Lead / leg wires healthiness check.",
      "Danger zone suitably cordoned and flagmen posted at important points.",
      "Local authority has been informed about the blasting time.",
      "Approved quality explosive and detonators used.",
      "All electronic items/ radios, mobile phones, pagers electric power circuits and lights in the vicinity within 70m of loading points are switched off",
      "All detonators from same manufacturer.",
      "Notification to other likely affected contractor / personnel.",
      "Is the LOTO process followed, if applicable?",
      "Ambulance / Emergency van kept ready.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Wooden tamping sticks used for stemming holes.",
      "Blaster shelter available and in good condition",
      "Personnel are taken to respective ' SHELTER ZONE' and area been cordoned off and all persons maintained to a safe distance",
      "Alert siren blown 3 times before blasting.",
      "Detonators checked individually for continuity & resistance",
      "Deployed only authorized license holder blaster.",
      "Weather any mis fire detected",
      "Ensure respective shelter zone fan put 'ON' first",
      "Remaining Explosive & Detonators are cleared from the area.",
      "All clear siren / signal blown or conveyed.",
      "Gas testing carried out & ensure the gas limits",
      "Aafter 5 minutes of blast, a careful inspection of the face is made by the expert to.",
      "Explosive reconciliation records are maintained.",
      "Send information to access controller after defuming is completed."
    ]
  },
  "Electrical Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P004",
      ref: "ADL-OH&S-SOP-07",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Equipment isolated from all source of supply.",
      "Double insulated / wooden handled tools used.",
      "Permission for the intended work been confirmed from project manager / concern.",
      "Working area has been barricaded/ isolated.",
      "Tagout or warning tag is secured onto the energy isolating point",
      "Safety lock fixed to secure temporary earth or Isolated.",
      "Lockout device fixed at all point of isolation.",
      "Equipment / Electrical panel/DB's been proved dead by competent electrician.",
      "Where the work involves a cable has it been identified with certainty.",
      "Caution / danger sign fixed at all points of isolation.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Lockout key handed over to the responsible person.",
      "Notification to other likely affected contractor / personnel.",
      "Mandatory PPE's like rubber gloves, electrical safety shoes, emergency light etc provided."
    ]
  },
  "Excavation Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P005",
      ref: "ADL-OH&S-SOP-08",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Removed soil should be deposited at least 1.5 M from edge of trench / pit.",
      "Is the LOTO process followed, if applicable?",
      "Relevant personal protective equipment available",
      "Access ramp with not more than 15° gradient.",
      "Dewatering pumps available and working.",
      "Shoring / Strutting provided as recommended by consultant.",
      "Access ladder / Doka stair provided.",
      "Excavation / digging area demarcated.",
      "Existence of underground utilities and overhead utilities checked. ( gas line, electrical cable, water / sewer line, HT/LT lines etc…)",
      "Danger to structures/ building in the proximity checked.",
      "Barrication & Signages provided.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Angle of repose/ bench cut/ slope provided and maintained as per soil strata.",
      "Separate routes for man and material entry to be provided and kept clear.",
      "Notification to other likely affected contractor / personnel."
    ]
  },
  "Height Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P006",
      ref: "ADL-OH&S-SOP-09",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Supervision available at the place at all time.",
      "Is the LOTO process followed, if applicable?",
      "Ladder and scaffold secured and supported propely.",
      "All tools are fit and properly anchored and carried in bags / tool kit.",
      "Working area below safely barricaded.",
      "Whether illumination of mim 50LUX maintained at the work location.",
      "Weather condition normal and no wind pressure observed during the height work",
      "Working platform with full decking, double railing, access ladder, bracing, toe board, base plate/wheel lock etc…. Provided.",
      "Personnel provided with full body harness, fall arrestor & life line.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Area around the workplace cleared and all scraps removed after completion of work.",
      "Verticle and catch net provided below progress floor.",
      "Height pass issued to all the workers working at height.",
      "Notification to other likely affected contractor / personnel."
    ]
  },
  "Hot Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P007",
      ref: "ADL-OH&S-SOP-10",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Is the LOTO process followed, if applicable?",
      "Tin sheet / wet gunny bags/ fire retardant cloth/ sheet provided to contain hot spatters of welding / gas cutting.",
      "All electrical connection checked & routed through 30mA RCCB",
      "Face shield, leather hand gloves, welding suit /apron etc provided.",
      "Earth protection and earthing holder for welding machine checked.",
      "Wheel guard provided over rotating wheel & checked.",
      "The area immediately below the workplace has been cleared / removed of oil, grease & waste cotton etc…and precautionary measures were taken like fire blanket.",
      "Combustible material to be removed / covered in the vicinity.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Fire extinguisher, sand/water been kept handy at site.",
      "Welding machine checked for fitness and gas cutting set for flash back arrestor and NRV.",
      "Notification to other likely affected contractor / personnel.",
      "Water hose connection has been made for continuous water spray, if required."
    ]
  },
  "Lifting Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P008",
      ref: "ADL-OH&S-SOP-11",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Is proper site clearance available?",
      "Is Competent Rigger and Signalman available ?",
      "Operator & banks man provided with Walky Talkie?",
      "Are all lifitng tools tackles are third party certified and tagged? (Wire rope sling, buckets, D shackles, web slings etc.",
      "Is trained Crane Operator available ?",
      "Valid Third Party Inspection (TPI) Certificate for Crane/ Equipment available?",
      "Is Anti Collision Device operational & tested ?",
      "Are lifting appliances in good condition ?",
      "Is qualified Lifting Supervisor available ?",
      "Are all Legal documents regarding lifting activity available ? (Attach hard copies)",
      "Notification to other likely affected contractor / personnel.",
      "Are limit switches in good condition ?",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Are appropriate warning signage & barrication available at location ?",
      "Lift plan available and known to Crane operator and Banks man/ Rigger?",
      "Is lifting machine in good condition ?",
      "Is ASLI of lifting machine in working condition ?",
      "Are warning light & horn in good condition ?"
    ]
  },
  "Night Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P009",
      ref: "ADL-OH&S-SOP-12",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Is the LOTO process followed, if applicable?",
      "Illumination of min 50LUX maintained at the work place.",
      "Any unfavorable weather condition like heavy rain, wind / thunder.",
      "All electrically operated tools used with due care only by skilled workers.",
      "ll emergency No's displayed at site and known to night supervisor .",
      "Emergency vehical and first- aider with first-aid facility available at site during night work.",
      "All activities shall be carried out under proper supervision",
      "High visibility cloth provided and used by workers during night work",
      "Separate work permit obtained for Hot work, Height Work, Excavation, and confined space etc..",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Workers are tired and unfit for work due to continues work.",
      "Safety and legal local norms strictly followed. (Distrubance to local community) The work will not produce High noise level (Above 45 decibels)",
      "Proper communication system in place to inform emergency situation to project manager / safety engineer.",
      "Notification to other likely affected contractor / personnel."
    ]
  },
  "Permit To Open Manhole Cover / Cut-outs (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P010",
      ref: "ADL-OH&S-SOP-13",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Supervision available at the place at all time.",
      "Existing safety measures removed and reinstall appropriate measures at the time of work.",
      "Caution signages, red light / reflectors/ red flags been displayed at the location ( Specially at night)",
      "Installations like gas, electrical supply, water line, chemical line etc.. Disconnected in existing structure.",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Area bellow been fenced/ barricaded",
      "Separate routes for man and material entry to be provided and kept clear bellow Grill/ Guardrail to be removed.",
      "Fall protection PPE provided ( Fall grab arrestor & safety net etc..)",
      "Notification to other likely affected contractor / personnel."
    ]
  },
  "Pilling Work Permit (v1)": {
    metadata: {
      formatNo: "ADL-OH&S-P011",
      ref: "ADL-OH&S-SOP-14",
      issuedDate: "1st September 25",
      revNoDate: "R0"
    },
    questions: [
      "Underground utilities are checked before starting activities",
      "Reninforcement cage lifitng point is checked for its welding strength",
      "Needle vibrator is inspected and fit to use",
      "Pilling area - radius is barricaded with crash barriers and warning signages displayed",
      "A lifting point is made on the MS tube for lifting purpose",
      "Lifting appliance like wire rope sling, d schakle are inspected and fit to use ( with valid TPI certificate)",
      "Mandatory PPEs are used (Safety Helmet, Reflective Jacket, Gum Boots, Ear Plugs, Rubber Hand Gloves, Dust Mask, Safety Goggles, Harness Belt)",
      "Experienced and competent pilling rig operator engaged",
      "Pile hole is covered with steel mesh when not in use",
      "Pilling rig fit to use with valid TPI certificate (Attach inspection checklist)",
      "Banksman is available for the pilling rig",
      "Safe wokrking platfrom/access is provided over pile hole",
      "Generated soil is being disposed frequently by back hoe loader or wheel loader",
      "Wheel stopper is placed for the tranist mixer during concrete pouring",
      "TBT to workmen regarding hazards and working procedure conducted (Attach Attendance)",
      "Notification to other likely affected contractor / personnel."
    ]
  }
};
