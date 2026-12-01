// Verified project figures. Do not change without re-checking the thesis results.
export const CLASSES = ["Angular Leaf Spot", "Anthracnose", "Fresh Leaf", "Mosaic Virus", "Rust"];
export const CLASS_COUNTS = [635, 671, 620, 629, 625];
export const TOTAL_IMAGES = 3180;

export const ORIGINAL_SPLIT = { train: 2226, validation: 477, test: 477 };
export const GROUP_AWARE_SPLIT = { train: 2220, validation: 483, test: 477 };

// Original experimental results. Models 1-4 use the 477-image test set; Hybrid uses a filtered 343-image set.
export const PERFORMANCE = [
  { model: "ResNet50", correct: 474, total: 477, accuracy: 99.37, precision: 99.40, recall: 99.38, f1: 99.39, testSet: "Original (477)" },
  { model: "Augmented ResNet50", correct: 471, total: 477, accuracy: 98.74, precision: 98.79, recall: 98.76, f1: 98.77, testSet: "Original (477)" },
  { model: "ViT-B/16", correct: 474, total: 477, accuracy: 99.37, precision: 99.38, recall: 99.38, f1: 99.38, testSet: "Original (477)" },
  { model: "Augmented ViT-B/16", correct: 474, total: 477, accuracy: 99.37, precision: 99.39, recall: 99.39, f1: 99.39, testSet: "Original (477)" },
  { model: "Hybrid (ResNet50–ViT)", correct: 340, total: 343, accuracy: 99.13, precision: 99.19, recall: 99.16, f1: 99.17, testSet: "Filtered (343)" },
];

// Previously recorded group-aware experiment values provided for display.
// Not verified by saved evaluation artifacts in this repository; do not treat as independent generalization proof.
export const GROUP_AWARE_PERFORMANCE = [
  { model: "ResNet50", correct: 477, total: 477, accuracy: 100.0, precision: null, recall: null, f1: null, testSet: "Group-aware (477, provisional)" },
  { model: "ViT-B/16", correct: 476, total: 477, accuracy: 99.79, precision: null, recall: null, f1: null, testSet: "Group-aware (477, provisional)" },
  { model: "Hybrid (ResNet50–ViT)", correct: 477, total: 477, accuracy: 100.0, precision: null, recall: null, f1: null, testSet: "Group-aware (477, provisional)" },
];

// Final research/report links shown on the website.
export const RESEARCH_RESOURCES = [
  {
    model: "Swin Transformer (Swin-T)",
    title: "Swin-T Complete Research Report",
    description: "Complete research report, experimental results, evaluation, and supporting documentation for the Swin Transformer model.",
    action: "Open Report",
    url: "https://drive.google.com/file/d/1DRbzEkn5hAIiCvR31IFLvWiWRJwcLaaT/view?usp=sharing",
  },
  {
    model: "ResNet50–Swin-T Hybrid",
    title: "ResNet50–Swin-T Hybrid Complete Report",
    description: "Complete research report, hybrid model results, feature-level ablation study, and supporting experimental documentation.",
    action: "Open Report",
    url: "https://drive.google.com/file/d/1LTYZCjyPDEypDSRm2kroIC3O8Ab6T3i5/view?usp=sharing",
  },
  {
    model: "ResNet50",
    title: "ResNet50 Research Files",
    description: "ResNet50 model files and related research resources.",
    action: "Open Drive",
    url: "https://drive.google.com/drive/folders/1N0u-VM3ZBE0_7e29jNCqqfpVdb9Qw-qp?usp=sharing",
  },
];

export const LIMITATION =
  "The original experiments were conducted using the initial dataset split. A later dataset integrity audit identified group-level overlaps across the original training, validation, and test sets. Therefore, the original reported results should not be interpreted as fully independent estimates of model generalization. A group-aware split was subsequently prepared; any group-aware values shown separately are previously recorded and should be treated as provisional unless verified by saved evaluation artifacts.";
