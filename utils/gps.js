import * as Location from 'expo-location';
import { capturePointWithLocation } from './locationCapture.mjs';
export const captureApproximatePoint=()=>capturePointWithLocation(Location);
