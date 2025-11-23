#!/usr/bin/env python3

# ============================================================================
# TUTORIAL BUILDER INTEGRATION EXAMPLE
# ============================================================================
# This shows how to integrate the tutorial builder with the main ACCID system

from fastapi import FastAPI
from app_tutorial import register_tutorial_routes

# Create main ACCID FastAPI app
app = FastAPI(title="ACCID with Tutorial Builder", version="1.0.0")

# ============================================================================
# MAIN ACCID ROUTES (example)
# ============================================================================

@app.get("/")
async def accid_home():
    """Main ACCID home page"""
    return {"message": "ACCID Project Generator with Tutorial Builder"}

@app.get("/dashboard")
async def accid_dashboard():
    """ACCID dashboard"""
    return {"message": "ACCID Dashboard - includes tutorial projects"}

# ============================================================================
# INTEGRATE TUTORIAL BUILDER
# ============================================================================

# Register all tutorial builder routes
register_tutorial_routes(app)

# ============================================================================
# ADDITIONAL INTEGRATION FEATURES
# ============================================================================

@app.get("/api/projects/all")
async def get_all_projects():
    """Get both ACCID gallery projects and tutorial projects"""
    # This would combine both types of projects
    return {
        "gallery_projects": [],  # From main ACCID system
        "tutorial_projects": []  # From tutorial builder
    }

@app.post("/api/projects/convert-to-tutorial")
async def convert_gallery_to_tutorial():
    """Convert an existing gallery project to tutorial format"""
    # Migration logic would go here
    return {"success": True, "message": "Gallery converted to tutorial"}

# ============================================================================
# MAIN EXECUTION
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    
    print("🎯 Starting ACCID with Tutorial Builder Integration")
    print("🚀 Main ACCID: http://localhost:9847")
    print("📚 Tutorial Builder: http://localhost:9847/api/tutorial/")
    
    uvicorn.run(app, host="0.0.0.0", port=9847)
