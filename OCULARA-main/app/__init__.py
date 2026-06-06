import os
import sys

# Compute the absolute path to the backend/app directory
_current_dir = os.path.dirname(__file__)
_backend_path = os.path.abspath(os.path.join(_current_dir, "..", "backend", "app"))

# Ensure the backend app directory is part of this package's __path__ so submodules like app.database resolve
if _backend_path not in __path__:
    __path__.append(_backend_path)

def __getattr__(name: str):
    """Lazily import submodules from the backend/app package.
    Allows access via `app.database`, `app.models`, etc.
    """
    try:
        return __import__(f"{__name__}.{name}", fromlist=[name])
    except ModuleNotFoundError as e:
        raise AttributeError(f"module '{__name__}' has no attribute {name}") from e
