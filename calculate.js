import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';

const SPREADSHEET_ID = '13GUG1UxtnErYgeaF5hacox6r1qu0oiTwUvQR64O9j2Y';
const SHEET_NAME = 'Calculator';

export const calculate = async (params = {}, outputRanges = []) => {
    try {
        if (!params || typeof params !== 'object') {
            throw new Error('Input params must be an object');
        }

        if (Object.keys(params).length === 0) {
            throw new Error('Input params cannot be empty');
        }

        if (!Array.isArray(outputRanges)) {
            throw new Error('Output ranges must be an array');
        }

        if (outputRanges.length === 0) {
            throw new Error('Output ranges array cannot be empty');
        }

        for (const range of outputRanges) {
            if (!isValidCellAddress(range)) {
                throw new Error(`Invalid output cell address: ${range}`);
            }
        }

        for (const [cellAddress, value] of Object.entries(params)) {
            if (!isValidCellAddress(cellAddress)) {
                throw new Error(`Invalid cell address: ${cellAddress}`);
            }

            if (value === null || value === undefined) {
                throw new Error(`Value for cell ${cellAddress} cannot be null or undefined`);
            }

            if (typeof value === 'string' && value.trim().startsWith('=')) {
                throw new Error(`Cell ${cellAddress} cannot contain formula (potential security risk)`);
            }
        }

        const credentialsPath = path.join(process.cwd(), 'google-sheet-keys.json');
        if (!fs.existsSync(credentialsPath)) {
            throw new Error('Google credentials file not found: google-sheet-keys.json');
        }

        const credentialsContent = fs.readFileSync(credentialsPath, 'utf8');
        const credentials = JSON.parse(credentialsContent);

        const requiredFields = ['type', 'project_id', 'private_key', 'client_email'];
        const missingFields = requiredFields.filter(field => !credentials[field]);

        if (missingFields.length > 0) {
            throw new Error(`Missing required fields in google-sheet-keys.json: ${missingFields.join(', ')}`);
        }

        const auth = new google.auth.JWT(
            credentials.client_email,
            null,
            credentials.private_key,
            ['https://www.googleapis.com/auth/spreadsheets']
        );

        await auth.authorize();

        const sheets = google.sheets({ version: 'v4', auth: auth });

        const updateData = Object.entries(params).map(([cellAddress, value]) => ({
            range: `${SHEET_NAME}!${cellAddress}`,
            values: [[value]]
        }));

        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                valueInputOption: 'USER_ENTERED',
                data: updateData,
                includeValuesInResponse: false,
            },
        });

        const outputRangesWithSheet = outputRanges.map(range => 
            range.includes('!') ? range : `${SHEET_NAME}!${range}`
        );

        const readResponse = await sheets.spreadsheets.values.batchGet({
            spreadsheetId: SPREADSHEET_ID,
            ranges: outputRangesWithSheet,
            valueRenderOption: 'UNFORMATTED_VALUE',
            dateTimeRenderOption: 'FORMATTED_STRING',
        });

        const results = {};
        readResponse.data.valueRanges?.forEach((valueRange, index) => {
            const originalRange = outputRanges[index];
            const cellAddress = originalRange.includes('!') 
                ? originalRange.split('!')[1] 
                : originalRange;

            const value = valueRange.values?.[0]?.[0] ?? null;
            
            // Convert string numbers to numbers
            const processedValue = (value !== null && typeof value === 'string' && !isNaN(value) && value.trim() !== '') 
                ? Number(value) 
                : value;

            results[cellAddress] = processedValue;
        });

        return results;

    } catch (error) {
        throw new Error(`Calculation failed: ${error.message}`);
    }
};

function isValidCellAddress(cellAddress) {
    if (!cellAddress || typeof cellAddress !== 'string') return false;
    const pattern = /^[A-Z]+\d+$/;
    return pattern.test(cellAddress.toUpperCase());
}