# Use a lightweight and official Python image
FROM python:3.10-slim

# Set the working directory in the container
WORKDIR /app

# Copy the server script and web assets into the container
COPY app.py ./
COPY index.html ./
COPY app.js ./
COPY style.css ./
COPY assets/ ./assets/

# Expose port 8000 to access the kiosk server
EXPOSE 8000

# Start the Python HTTP server
CMD ["python", "app.py"]
