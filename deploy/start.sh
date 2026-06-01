#!/bin/bash
cd "$(dirname "$0")/server"
echo "Starting Event Reservation System..."
echo "Frontend: http://localhost:3001"
echo "API:      http://localhost:3001/api"
echo "Admin:    admin@example.com / admin123"
node --import tsx src/index.ts
