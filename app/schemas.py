"""Pydantic schemas: the shape of the API's input and output.

Pydantic validates every request BEFORE our code runs:
  * all 30 fields must be present           -> otherwise HTTP 422
  * each must be a number                   -> "abc" is rejected with HTTP 422
  * each must be >= 0 (sizes can't be negative)
  * no unknown extra fields (catches typos like "mean_raduis")
  * worst_X must be >= mean_X (worst = mean of the 3 largest values, so it can't be smaller)
"""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, model_validator

PROPERTIES = ['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity', 'concave_points', 'symmetry', 'fractal_dimension']


class PatientFeatures(BaseModel):
    """The 30 cell-nucleus measurements from one fine-needle aspirate."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "mean_radius": 17.99,
                "mean_texture": 10.38,
                "mean_perimeter": 122.8,
                "mean_area": 1001.0,
                "mean_smoothness": 0.1184,
                "mean_compactness": 0.2776,
                "mean_concavity": 0.3001,
                "mean_concave_points": 0.1471,
                "mean_symmetry": 0.2419,
                "mean_fractal_dimension": 0.07871,
                "radius_error": 1.095,
                "texture_error": 0.9053,
                "perimeter_error": 8.589,
                "area_error": 153.4,
                "smoothness_error": 0.0064,
                "compactness_error": 0.04904,
                "concavity_error": 0.05373,
                "concave_points_error": 0.01587,
                "symmetry_error": 0.03003,
                "fractal_dimension_error": 0.00619,
                "worst_radius": 25.38,
                "worst_texture": 17.33,
                "worst_perimeter": 184.6,
                "worst_area": 2019.0,
                "worst_smoothness": 0.1622,
                "worst_compactness": 0.6656,
                "worst_concavity": 0.7119,
                "worst_concave_points": 0.2654,
                "worst_symmetry": 0.4601,
                "worst_fractal_dimension": 0.1189,
            }
        },
    )

    # ---- mean values ----
    mean_radius: float = Field(..., ge=0, description="Mean radius of the cell nuclei")
    mean_texture: float = Field(..., ge=0, description="Mean texture of the cell nuclei")
    mean_perimeter: float = Field(..., ge=0, description="Mean perimeter of the cell nuclei")
    mean_area: float = Field(..., ge=0, description="Mean area of the cell nuclei")
    mean_smoothness: float = Field(..., ge=0, description="Mean smoothness of the cell nuclei")
    mean_compactness: float = Field(..., ge=0, description="Mean compactness of the cell nuclei")
    mean_concavity: float = Field(..., ge=0, description="Mean concavity of the cell nuclei")
    mean_concave_points: float = Field(..., ge=0, description="Mean concave points of the cell nuclei")
    mean_symmetry: float = Field(..., ge=0, description="Mean symmetry of the cell nuclei")
    mean_fractal_dimension: float = Field(..., ge=0, description="Mean fractal dimension of the cell nuclei")

    # ---- error values ----
    radius_error: float = Field(..., ge=0, description="Standard error of the radius of the cell nuclei")
    texture_error: float = Field(..., ge=0, description="Standard error of the texture of the cell nuclei")
    perimeter_error: float = Field(..., ge=0, description="Standard error of the perimeter of the cell nuclei")
    area_error: float = Field(..., ge=0, description="Standard error of the area of the cell nuclei")
    smoothness_error: float = Field(..., ge=0, description="Standard error of the smoothness of the cell nuclei")
    compactness_error: float = Field(..., ge=0, description="Standard error of the compactness of the cell nuclei")
    concavity_error: float = Field(..., ge=0, description="Standard error of the concavity of the cell nuclei")
    concave_points_error: float = Field(..., ge=0, description="Standard error of the concave points of the cell nuclei")
    symmetry_error: float = Field(..., ge=0, description="Standard error of the symmetry of the cell nuclei")
    fractal_dimension_error: float = Field(..., ge=0, description="Standard error of the fractal dimension of the cell nuclei")

    # ---- worst values ----
    worst_radius: float = Field(..., ge=0, description="Worst (mean of 3 largest) radius of the cell nuclei")
    worst_texture: float = Field(..., ge=0, description="Worst (mean of 3 largest) texture of the cell nuclei")
    worst_perimeter: float = Field(..., ge=0, description="Worst (mean of 3 largest) perimeter of the cell nuclei")
    worst_area: float = Field(..., ge=0, description="Worst (mean of 3 largest) area of the cell nuclei")
    worst_smoothness: float = Field(..., ge=0, description="Worst (mean of 3 largest) smoothness of the cell nuclei")
    worst_compactness: float = Field(..., ge=0, description="Worst (mean of 3 largest) compactness of the cell nuclei")
    worst_concavity: float = Field(..., ge=0, description="Worst (mean of 3 largest) concavity of the cell nuclei")
    worst_concave_points: float = Field(..., ge=0, description="Worst (mean of 3 largest) concave points of the cell nuclei")
    worst_symmetry: float = Field(..., ge=0, description="Worst (mean of 3 largest) symmetry of the cell nuclei")
    worst_fractal_dimension: float = Field(..., ge=0, description="Worst (mean of 3 largest) fractal dimension of the cell nuclei")

    @model_validator(mode="after")
    def worst_not_below_mean(self) -> "PatientFeatures":
        for p in PROPERTIES:
            if getattr(self, f"worst_{p}") < getattr(self, f"mean_{p}"):
                raise ValueError(f"worst_{p} must be >= mean_{p} (worst is the mean of the 3 largest values)")
        return self


class Contribution(BaseModel):
    feature: str
    value: float = Field(description="The value that was sent for this feature")
    shap_value: float = Field(description="Push on the log-odds: + towards malignant, - towards benign")
    direction: str


class Explanation(BaseModel):
    base_value: float = Field(description="Model log-odds for an average reference patient")
    top_contributions: list[Contribution]


class PredictionResponse(BaseModel):
    prediction: str = Field(description="'malignant' or 'benign'")
    probability_malignant: float
    threshold: float = Field(description="Decision threshold tuned for high recall")
    explanation: Explanation
    disclaimer: str = "Educational project. Not a medical device; not for diagnosis."


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool


class ModelInfo(BaseModel):
    model: str
    threshold: float
    target_recall: float
    n_features: int
    test_metrics: dict
    sklearn_version: str
    trained_at: str
