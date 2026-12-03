import type { CampaignDefinition, EndingId, SceneDefinition } from "@/lib/domain/types";

const scenes: Record<string, SceneDefinition> = {
  atrium_of_static: {
    id: "atrium_of_static",
    chapter: 1,
    title: "Atrium of Static",
    objective: "Learn why the clocks in the atrium are humming your childhood lullaby.",
    openingBeat:
      "You wake beneath a ceiling of silent brass bells. Every clock in the atrium points to 3:17, though none agree on how time should move.",
    atmosphere:
      "Brass, dust, and distant choir-static. The room feels like a memory that has been polished too often.",
    npcs: ["iris_vale", "bell_clerk"],
    allowedTransitions: ["red_archive", "observatory_stair"],
    transitionRequirements: {
      red_archive: ["heard_lullaby"],
      observatory_stair: ["noted_bell_pattern"],
    },
    discoverableClues: ["lullaby_sequence", "brass_bell_pattern"],
    discoverableInventory: ["bell_key"],
    mutableFlags: ["heard_lullaby", "noted_bell_pattern", "took_bell_key"],
    suggestionPool: [
      "Ask Iris why the clocks know your name.",
      "Trace the humming wire beneath the central bell.",
      "Pocket the loose bell key before the sound changes.",
    ],
    hintPool: [
      "The lullaby matters more than the bells themselves.",
      "Iris only answers directly if you mention the clocks first.",
    ],
  },
  red_archive: {
    id: "red_archive",
    chapter: 2,
    title: "Red Archive",
    objective: "Find who altered the ledger for the night of the missing witness.",
    openingBeat:
      "Rows of lacquer-red shelving bend inward like a throat. The ledgers breathe when you get too close.",
    atmosphere:
      "Paper varnish, copper filings, and a pulse under the floorboards.",
    npcs: ["iris_vale", "witness_moth"],
    allowedTransitions: ["drowned_gallery", "mirror_greenhouse"],
    transitionRequirements: {
      drowned_gallery: ["saw_missing_entry"],
      mirror_greenhouse: ["found_witness_name"],
    },
    discoverableClues: ["missing_ledger_entry", "witness_true_name"],
    discoverableInventory: ["carbon_ribbon"],
    mutableFlags: ["saw_missing_entry", "found_witness_name", "took_carbon_ribbon"],
    suggestionPool: [
      "Hold a page against the red lamp to reveal the scratch marks.",
      "Confront the witness-moth about the erased signature.",
      "Lift the carbon ribbon from the jammed type wheel.",
    ],
    hintPool: [
      "The erased line mirrors the bell pattern from the atrium.",
      "The witness-moth responds to the rhythm of copied names.",
    ],
  },
  observatory_stair: {
    id: "observatory_stair",
    chapter: 2,
    title: "Observatory Stair",
    objective: "Reach the upper lens and decode the city's false sunrise.",
    openingBeat:
      "The staircase coils around a black lens that reflects yesterday instead of light.",
    atmosphere:
      "Dry ozone, iron handrails, and the feeling of being watched from above.",
    npcs: ["bell_clerk"],
    allowedTransitions: ["mirror_greenhouse", "switchboard_sanctum"],
    transitionRequirements: {
      mirror_greenhouse: ["decoded_sunrise"],
      switchboard_sanctum: ["mapped_false_dawn"],
    },
    discoverableClues: ["false_sunrise_map", "lens_inscription"],
    discoverableInventory: ["silver_thread"],
    mutableFlags: ["decoded_sunrise", "mapped_false_dawn", "took_silver_thread"],
    suggestionPool: [
      "Lean through the lens until the handwriting aligns.",
      "Ask the Bell Clerk why the sunrise only appears on the wrong side of the glass.",
      "Wind the silver thread around the stairwell rung.",
    ],
    hintPool: [
      "The false dawn map lines up with one entry in the red archive.",
      "Silver thread and carbon ribbon were made to meet.",
    ],
  },
  drowned_gallery: {
    id: "drowned_gallery",
    chapter: 3,
    title: "Drowned Gallery",
    objective: "Recover the portrait that was submerged to hide the conspirator.",
    openingBeat:
      "Paintings float face down in black water that never reaches your shoes, only your reflection.",
    atmosphere:
      "Oil, salt, and a choral echo coming from the drains.",
    npcs: ["iris_vale", "witness_moth"],
    allowedTransitions: ["switchboard_sanctum", "ledger_choir"],
    transitionRequirements: {
      switchboard_sanctum: ["recovered_portrait"],
      ledger_choir: ["named_conspirator"],
    },
    discoverableClues: ["drowned_portrait", "conspirator_signet"],
    discoverableInventory: ["glass_reed"],
    mutableFlags: ["recovered_portrait", "named_conspirator", "took_glass_reed"],
    suggestionPool: [
      "Tilt the nearest frame until the trapped air spells a name.",
      "Compare the portrait seal to the archive scratch marks.",
      "Break the black-water surface with the glass reed.",
    ],
    hintPool: [
      "The portrait only reveals itself if you already know the witness name.",
      "The drowned seal pairs with the bell key.",
    ],
  },
  mirror_greenhouse: {
    id: "mirror_greenhouse",
    chapter: 4,
    title: "Mirror Greenhouse",
    objective: "Harvest the memory bloom without letting it rewrite your motive.",
    openingBeat:
      "Every pane shows you entering the room for a different reason. Vines whisper alternate confessions.",
    atmosphere:
      "Wet glass, star-thistle pollen, and heat trapped beneath silver mirrors.",
    npcs: ["iris_vale", "bell_clerk"],
    allowedTransitions: ["switchboard_sanctum", "ledger_choir"],
    transitionRequirements: {
      switchboard_sanctum: ["harvested_memory_bloom"],
      ledger_choir: ["refused_false_confession"],
    },
    discoverableClues: ["memory_bloom_pollen", "false_confession"],
    discoverableInventory: ["memory_bloom"],
    mutableFlags: [
      "harvested_memory_bloom",
      "refused_false_confession",
      "took_memory_bloom",
    ],
    suggestionPool: [
      "Ask your reflection which confession it wants you to sign.",
      "Harvest the bloom with thread instead of bare hands.",
      "Listen for which pane still echoes the atrium lullaby.",
    ],
    hintPool: [
      "The bloom is safer when handled with something metallic or threaded.",
      "A false confession can still point to a true conspirator.",
    ],
  },
  switchboard_sanctum: {
    id: "switchboard_sanctum",
    chapter: 5,
    title: "Switchboard Sanctum",
    objective: "Reconnect the city's cut memory lines before the bell toll rewrites the case.",
    openingBeat:
      "Thousands of wires hang like organ roots from the ceiling. Some carry voices, others carry absences.",
    atmosphere:
      "Warm copper, machine breath, and pressure behind the eyes.",
    npcs: ["bell_clerk", "witness_moth"],
    allowedTransitions: ["ledger_choir", "eclipse_atrium"],
    transitionRequirements: {
      ledger_choir: ["rerouted_memory_lines"],
      eclipse_atrium: ["stabilized_switchboard"],
    },
    discoverableClues: ["cut_memory_lines", "bellmaster_order"],
    discoverableInventory: ["switchboard_seal"],
    mutableFlags: [
      "rerouted_memory_lines",
      "stabilized_switchboard",
      "heard_bellmaster_order",
      "took_switchboard_seal",
    ],
    suggestionPool: [
      "Pair the carbon ribbon with the silver thread to bridge a dead line.",
      "Follow the loudest silence to the severed command wire.",
      "Seal the switchboard with the brass key before it scrambles again.",
    ],
    hintPool: [
      "Two earlier items combine here.",
      "The sanctum is where the Bell Clerk starts lying with confidence.",
    ],
  },
  ledger_choir: {
    id: "ledger_choir",
    chapter: 6,
    title: "Ledger Choir",
    objective: "Force the choir to sing the unedited version of the conspiracy.",
    openingBeat:
      "Bound ledgers hang from choir stands, each page turning itself in rhythm with unseen singers.",
    atmosphere:
      "Paper-cut incense, ceremonial breath, and a vibration in your teeth.",
    npcs: ["iris_vale", "bell_clerk", "witness_moth"],
    allowedTransitions: ["eclipse_atrium"],
    transitionRequirements: {
      eclipse_atrium: ["heard_true_chorus"],
    },
    discoverableClues: ["true_chorus_transcript", "iris_secret_bargain"],
    discoverableInventory: ["choir_wax"],
    mutableFlags: ["heard_true_chorus", "learned_iris_bargain", "took_choir_wax"],
    suggestionPool: [
      "Command the choir with the switchboard seal.",
      "Ask Iris what she traded to keep the witness alive.",
      "Press choir wax over the warmest line of text.",
    ],
    hintPool: [
      "The choir obeys whichever artifact best represents official truth.",
      "Iris has been hiding a bargain, not the murder.",
    ],
  },
  eclipse_atrium: {
    id: "eclipse_atrium",
    chapter: 7,
    title: "Eclipse Atrium",
    objective: "Choose how the house will remember the truth when the bell finally tolls.",
    openingBeat:
      "You return to the first atrium under an indoor eclipse. The bells are no longer humming; they are waiting.",
    atmosphere:
      "End-of-ritual stillness, velvet ash, and a city listening through the walls.",
    npcs: ["iris_vale", "bell_clerk", "witness_moth"],
    allowedTransitions: [],
    transitionRequirements: {},
    discoverableClues: [],
    discoverableInventory: [],
    mutableFlags: ["rang_bell", "spared_iris", "fed_moth"],
    suggestionPool: [
      "Break the bell sequence and free the city from curated memory.",
      "Accept the archive's bargain and become its next keeper.",
      "Offer the preserved truth to the witness-moth and let the house molt.",
    ],
    hintPool: [
      "All three endings are valid, but each requires a different truth to be in your hands.",
    ],
    endings: [
      {
        id: "break-the-bell",
        label: "Break the Bell",
        requires: ["heard_true_chorus", "stabilized_switchboard"],
      },
      {
        id: "join-the-archive",
        label: "Join the Archive",
        requires: ["learned_iris_bargain", "heard_bellmaster_order"],
      },
      {
        id: "feed-the-moth",
        label: "Feed the Moth",
        requires: ["found_witness_name", "harvested_memory_bloom"],
      },
    ],
  },
};

export const campaign: CampaignDefinition = {
  id: "house-of-mnemosyne",
  title: "House of Mnemosyne",
  premise:
    "A memory palace in revolt is rewriting the record of a vanished witness, and only you remember enough of the original crime to stop it.",
  startSceneId: "atrium_of_static",
  clues: {
    lullaby_sequence: {
      label: "Lullaby Sequence",
      description: "A four-note bell pattern identical to the one your mother used to calm you.",
    },
    brass_bell_pattern: {
      label: "Bell Pattern",
      description: "The order in which the brass bells shiver before the clocks reset.",
    },
    missing_ledger_entry: {
      label: "Missing Ledger Entry",
      description: "An erased line naming who escorted the witness on the night of the disappearance.",
    },
    witness_true_name: {
      label: "Witness True Name",
      description: "The name hidden beneath all the house's euphemisms.",
    },
    false_sunrise_map: {
      label: "False Sunrise Map",
      description: "A star chart showing how the house fakes morning to hide ritual time.",
    },
    lens_inscription: {
      label: "Lens Inscription",
      description: "An inscription warning that memory is a weapon when polished into myth.",
    },
    drowned_portrait: {
      label: "Drowned Portrait",
      description: "A submerged portrait revealing the conspirator's face beneath varnish bloom.",
    },
    conspirator_signet: {
      label: "Conspirator Signet",
      description: "A signet matching the seal pressed into the drowned frame.",
    },
    memory_bloom_pollen: {
      label: "Memory Bloom Pollen",
      description: "Pollen that makes every nearby reflection confess a different motive.",
    },
    false_confession: {
      label: "False Confession",
      description: "A confession the house wants you to adopt because the truth is less controllable.",
    },
    cut_memory_lines: {
      label: "Cut Memory Lines",
      description: "Switchboard cables severed to keep certain recollections from spreading.",
    },
    bellmaster_order: {
      label: "Bellmaster Order",
      description: "A formal order proving the Bell Clerk supervised the rewriting of testimony.",
    },
    true_chorus_transcript: {
      label: "True Chorus Transcript",
      description: "The choir's unedited account of the conspiracy and who tried to contain it.",
    },
    iris_secret_bargain: {
      label: "Iris's Bargain",
      description: "Proof that Iris traded custody of the witness to keep the house from killing them outright.",
    },
  },
  inventory: {
    bell_key: {
      label: "Bell Key",
      description: "A brass key warm enough to imply recent use.",
    },
    carbon_ribbon: {
      label: "Carbon Ribbon",
      description: "A stained ribbon that records pressure better than ink.",
    },
    silver_thread: {
      label: "Silver Thread",
      description: "A conductive thread made to bridge ceremonial circuits.",
    },
    glass_reed: {
      label: "Glass Reed",
      description: "A hollow reed that parts reflected water without breaking it.",
    },
    memory_bloom: {
      label: "Memory Bloom",
      description: "A flower that stores emotional residue like dew.",
    },
    switchboard_seal: {
      label: "Switchboard Seal",
      description: "A seal that authenticates whichever story it touches.",
    },
    choir_wax: {
      label: "Choir Wax",
      description: "Soft wax that captures spoken truth as an impression.",
    },
  },
  suspects: {
    iris_vale: {
      label: "Iris Vale",
      initialTrust: 1,
      initialStatus: "Archivist under suspicion",
      initialNotes: ["Knows more than she will say outright."],
    },
    bell_clerk: {
      label: "Bell Clerk",
      initialTrust: -1,
      initialStatus: "Ceremonial functionary",
      initialNotes: ["Speaks as if the house has already acquitted him."],
    },
    witness_moth: {
      label: "Witness-Moth",
      initialTrust: 0,
      initialStatus: "Shifting informant",
      initialNotes: ["Only answers fully when its true name is honored."],
    },
  },
  scenes,
  endings: {
    "break-the-bell": {
      label: "Break the Bell",
      epilogue:
        "You shatter the bell sequence and flood the city with its buried memories. Truth arrives like a storm instead of a verdict.",
    },
    "join-the-archive": {
      label: "Join the Archive",
      epilogue:
        "You accept stewardship of the house, preserving the truth but choosing which version the city can survive.",
    },
    "feed-the-moth": {
      label: "Feed the Moth",
      epilogue:
        "You let the witness-moth consume the curated record. The house molts, and history grows wings instead of roots.",
    },
  },
};

export const orderedScenes = Object.values(scenes).sort(
  (left, right) => left.chapter - right.chapter,
);

export function getScene(sceneId: string) {
  return campaign.scenes[sceneId];
}

export function getEnding(endingId: EndingId) {
  return campaign.endings[endingId];
}
