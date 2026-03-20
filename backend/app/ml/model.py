from pathlib import Path
from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch

from ..config import MODEL_DIR


class StudyClassifier:
    """
    Wrapper around a fine-tuned DistilBERT (or similar) model that
    classifies YouTube titles/descriptions as study vs entertainment.
    """

    def __init__(self, model_dir: str | None = None):
        model_dir = model_dir or MODEL_DIR
        model_path = Path(model_dir)
        if not model_path.exists():
            raise RuntimeError(
                f"Model directory {model_path} does not exist. "
                "Train the model with train.py first."
            )
        self.tokenizer = AutoTokenizer.from_pretrained(model_path)
        self.model = AutoModelForSequenceClassification.from_pretrained(model_path)
        self.model.eval()
        # Assumes label 0 = entertainment, 1 = study
        self.id2label = {0: "entertainment", 1: "study"}

    @torch.inference_mode()
    def predict(self, title: str, description: str | None = None) -> dict:
        text = title
        if description:
            text = f"{title} [SEP] {description}"
        enc = self.tokenizer(
            text,
            truncation=True,
            max_length=128,
            padding="max_length",
            return_tensors="pt",
        )
        outputs = self.model(**enc)
        probs = outputs.logits.softmax(dim=-1)[0]
        pred_id = int(probs.argmax().item())
        label = self.id2label[pred_id]
        return {
            "label": label,
            "score": float(probs[pred_id].item()),
        }

    def decide(self, title: str, description: str | None = None) -> str:
        pred = self.predict(title, description)
        return "allow" if pred["label"] == "study" else "block"


classifier_singleton: StudyClassifier | None = None


def get_classifier() -> StudyClassifier:
    global classifier_singleton
    if classifier_singleton is None:
        classifier_singleton = StudyClassifier()
    return classifier_singleton

