#!/bin/bash

# Fix Expo virtual entry issue
echo "Cleaning Expo cache and .expo directory..."
rm -rf .expo
rm -rf node_modules/.cache

echo "Starting Expo to regenerate .expo directory..."
echo "Press Ctrl+C after you see 'Metro waiting on...' to stop"
npx expo start --clear


