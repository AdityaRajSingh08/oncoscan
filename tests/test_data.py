"""Unit tests: the data layer."""
from ml.data import FEATURE_NAMES, load_data, train_test_data


def test_shape_and_no_missing_values():
    X, y = load_data()
    assert X.shape == (569, 30)
    assert X.isna().sum().sum() == 0
    assert len(FEATURE_NAMES) == 30


def test_labels_are_flipped_so_malignant_is_1():
    _, y = load_data()
    assert set(y.unique()) == {0, 1}
    assert (y == 1).sum() == 212   # malignant
    assert (y == 0).sum() == 357   # benign


def test_split_is_stratified_and_reproducible():
    X_tr, X_te, y_tr, y_te = train_test_data()
    assert len(X_tr) == 455 and len(X_te) == 114
    # Both parts keep roughly the 37% malignant ratio
    assert abs(y_tr.mean() - y_te.mean()) < 0.02
    # Same seed -> same split every time
    assert list(train_test_data()[1].index) == list(X_te.index)
