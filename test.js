import { calculate } from './calculate.js';

async function runTest() {
    console.log('Testing calculate function...\n');
    
    try {
        const testParams = {
            'E4': 5,
            'E10': 30,
            'E11': 1000000,
        };
        const outputRanges = [
            'E18',
            'E19',
            'E20',
            'E21',
            'E22',
            'E26',
            'E27',
            'E28'
        ];
        
        console.log('Input parameters:');
        console.log(JSON.stringify(testParams, null, 2));
        console.log('Output ranges:', outputRanges);

        const result2 = await calculate(testParams, outputRanges);
        
        console.log('Calculation results:');
        console.log(JSON.stringify(result2, null, 2));
        console.log('\nTest completed successfully!');
        
    } catch (error) {
        console.error('Test failed:', error.message);
        process.exit(1);
    }
}

runTest();