#!/bin/bash

echo "Starting Resume Parser Application..."
echo

echo "Installing dependencies..."
npm run install:all

echo
echo "Starting both frontend and backend servers..."
npm run dev:full
