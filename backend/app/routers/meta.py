"""
meta.py — lists of traditions, regions and languages the app supports.

    GET /api/meta

The frontend uses this to build the "choose your religion / country / language"
screens, so adding a region in content/meta.json shows up in the app automatically.
"""
from fastapi import APIRouter

from ..services.content_loader import load_meta

router = APIRouter(tags=["meta"])


@router.get("/meta")
def get_meta():
    return load_meta()
