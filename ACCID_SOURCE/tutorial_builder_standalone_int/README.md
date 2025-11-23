# 🎯 Tutorial Builder - Standalone

A powerful, interactive tutorial creation system with custom backgrounds and story flow connections.

## ✨ Features

- **Custom Backgrounds**: Upload images, videos, or PDFs as tutorial backgrounds
- **Node-Based System**: Four types of content nodes (General, Grouper, Info, Pooler)
- **Story Flow**: Create connections between nodes for narrative flow
- **Zoom Levels**: Navigate between overview and detail levels
- **Dropbox Integration**: Cloud storage for all media assets
- **Dual Interface**: Grid editor for creation + Location view for presentation
- **Standalone**: No database required, runs anywhere with Python

## 🚀 Quick Start

1. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Server**:
   ```bash
   python app.py
   ```

3. **Open Browser**:
   - Main interface: http://localhost:9847
   - Create your first tutorial and access it at: http://[project-name].localhost:9847

## 📁 Project Structure

```
tutorial_builder_standalone/
├── app.py                 # Main FastAPI application
├── requirements.txt       # Python dependencies
├── templates/            # Tutorial template files
│   ├── grid/            # Grid editor interface
│   └── location/        # Location view interface
├── data/                # Tutorial projects (auto-created)
└── README.md           # This file
```

## 🎨 Tutorial Creation Workflow

1. **Create Project**: Enter project name and title
2. **Upload Background**: Add custom image/video/PDF background
3. **Add Content**: Create nodes with different types:
   - 🔗 **General**: Quick transit nodes
   - 📁 **Grouper**: Overview nodes with aggregated info
   - 📄 **Info**: Full detail nodes with complete information
   - 🌐 **Pooler**: Connection hub nodes showing relationships
4. **Create Connections**: Link nodes for story flow
5. **Position Content**: Place nodes on your background
6. **Share**: Access tutorial at project URL

## 🔧 Configuration

- **Port**: Set `PORT` environment variable (default: 9847)
- **Data Directory**: Projects stored in `./data/` directory
- **Dropbox**: Configure tokens for cloud storage integration

## 🌟 Advanced Features

- **Zoom System**: Three levels (Overview, Sections, Details)
- **Focus Mode**: Isolate specific story branches
- **Node Conversion**: Change node types with data migration
- **Connection Types**: Next, Related, Parent, Child relationships
- **Export**: JSON export for backup/migration

## 📝 API Endpoints

- `POST /api/tutorial/create-project` - Create new tutorial
- `GET /api/tutorial/projects` - List all tutorials
- `POST /api/tutorial/{project}/upload-background` - Upload background
- `GET/PUT/DELETE /api/tutorial/{project}/nodes` - Node management
- `POST/DELETE /api/tutorial/{project}/nodes/{id}/connections` - Connection management

## 🎯 Use Cases

- **Educational Content**: Interactive lessons and courses
- **Documentation**: Visual guides with story flow
- **Presentations**: Non-linear, explorable content
- **Training Materials**: Step-by-step tutorials
- **Storytelling**: Interactive narratives

## 🚀 Deployment

This is a standalone application that can be deployed anywhere Python runs:

- **Local Development**: `python app.py`
- **Production**: Use gunicorn or similar WSGI server
- **Docker**: Create container with Python + FastAPI
- **Cloud**: Deploy to Heroku, AWS, GCP, etc.

## 📄 License

Created as part of the ACCID project. Designed for easy extraction and standalone deployment.

---

**🎯 Start creating interactive tutorials today!**
