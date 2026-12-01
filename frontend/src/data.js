// Verified project figures. Do not change without re-checking the thesis results.
export const CLASSES = ["Angular Leaf Spot", "Anthracnose", "Fresh Leaf", "Mosaic Virus", "Rust"];
export const CLASS_COUNTS = [635, 671, 620, 629, 625];
export const TOTAL_IMAGES = 3180;

export const ORIGINAL_SPLIT = { train: 2226, validation: 477, test: 477 };
export const GROUP_AWARE_SPLIT = { train: 2220, validation: 483, test: 477 };

// Current research sources and metrics from the supplied research files.
export const RESEARCH_MODELS = [
  {
    model: "ResNet50",
    title: "ResNet50 Research",
    description: "ResNet50 ablation results from the supplied Hybrid research package, evaluated on the 477-image group-aware test set.",
    details: "Feature dimension: 2,048 · Best epoch: 7",
    correct: 474,
    total: 477,
    accuracy: 99.37,
    precision: 99.38,
    recall: 99.39,
    f1: 99.38,
    testSet: "Group-aware test set (477)",
    action: "Open Research Files",
    url: "https://drive.google.com/drive/folders/1N0u-VM3ZBE0_7e29jNCqqfpVdb9Qw-qp?usp=sharing",
  },
  {
    model: "Swin-T",
    title: "Swin-T Research",
    description: "Swin-T research report results from the supplied eight-epoch experiment, evaluated on the 477-image test set.",
    details: "Feature dimension: 768 · Best epoch: 6 · Input: 224×224",
    correct: 473,
    total: 477,
    accuracy: 99.16,
    precision: 99.18,
    recall: 99.19,
    f1: 99.17,
    testSet: "Swin-T test set (477)",
    action: "Open Report",
    url: "https://drive.google.com/file/d/1LTYZCjyPDEypDSRm2kroIC3O8Ab6T3i5/view?usp=sharing",
  },
  {
    model: "ResNet50–Swin-T Hybrid",
    title: "ResNet50–Swin-T Hybrid Research",
    description: "Verified hybrid results and feature-level ablation evidence from the supplied local Hybrid Complete Report package.",
    details: "Combined feature dimension: 2,816 · Best epoch: 1",
    correct: 476,
    total: 477,
    accuracy: 99.79,
    precision: 99.79,
    recall: 99.80,
    f1: 99.79,
    testSet: "Verified group-aware test set (477)",
    action: "Open Report",
    url: "https://drive.google.com/file/d/1DRbzEkn5hAIiCvR31IFLvWiWRJwcLaaT/view?usp=sharing",
  },
];
