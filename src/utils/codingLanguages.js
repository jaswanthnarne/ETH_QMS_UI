/**
 * Shared Language Catalog (Python & JavaScript Only), Sample (Starter) & Correct
 * (Reference Solution) Templates, and Admin Sample Presets for Coding Questions.
 */

export const CODING_LANGUAGES = [
    { id: 'python', label: 'Python 3', short: 'Python', ext: 'main.py' },
    { id: 'javascript', label: 'JavaScript (Node.js)', short: 'JS', ext: 'main.js' }
];

export const ALL_LANGUAGE_IDS = CODING_LANGUAGES.map((l) => l.id);

export const getLanguageLabel = (id) =>
    CODING_LANGUAGES.find((l) => l.id === id)?.label || String(id || 'Python 3');

export const DEFAULT_STARTER_CODES = {
    python: `import sys

def main():
    data = sys.stdin.read().strip()
    # Write your solution here and print the final output
    print(data)

if __name__ == "__main__":
    main()
`,
    javascript: `const fs = require('fs');

function main() {
    const input = fs.readFileSync(0, 'utf8').trim();
    // Write your solution here and log the final output
    console.log(input);
}

main();
`
};

export const createDefaultCodingDetails = (policy = null) => {
    const languageMode = policy?.languageMode === 'specific' ? 'specific' : 'all';
    const filteredPolicyLangs = Array.isArray(policy?.allowedLanguages)
        ? policy.allowedLanguages.filter((l) => ALL_LANGUAGE_IDS.includes(l))
        : [];
    const allowedLanguages =
        languageMode === 'specific' && filteredPolicyLangs.length > 0
            ? [...filteredPolicyLangs]
            : [...ALL_LANGUAGE_IDS];
    const defaultLanguage = allowedLanguages.includes(policy?.defaultLanguage)
        ? policy.defaultLanguage
        : allowedLanguages[0];

    return {
        title: '',
        languageMode,
        allowedLanguages,
        defaultLanguage,
        constraints: '',
        inputFormat: '',
        outputFormat: '',
        example: '',
        explanation: '',
        starterCodes: { ...DEFAULT_STARTER_CODES },
        solutionCodes: {
            python: '',
            javascript: ''
        },
        testCases: [
            { input: '', expectedOutput: '', isHidden: false, explanation: '' },
            { input: '', expectedOutput: '', isHidden: true, explanation: '' }
        ]
    };
};

export const CODING_PROBLEM_PRESETS = [
    {
        id: 'sum_two',
        label: 'Sum of Two Numbers',
        title: 'Sum of Two Numbers',
        text: 'Write a program that reads two space-separated integers A and B from standard input and prints their sum (A + B).',
        inputFormat: 'A single line containing two space-separated integers A and B.',
        outputFormat: 'A single integer representing A + B.',
        constraints: '-10^9 <= A, B <= 10^9',
        example: 'Input:\n12 8\n\nOutput:\n20',
        explanation: 'Read both integers from stdin and output A + B in O(1) time and space.',
        starterCodes: {
            python: `a, b = map(int, input().split())\n# Write your solution here and print A + B\n`,
            javascript: `const fs = require('fs');\nconst [a, b] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n// Write your solution here and log A + B\n`
        },
        solutionCodes: {
            python: `a, b = map(int, input().split())\nprint(a + b)\n`,
            javascript: `const fs = require('fs');\nconst [a, b] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconsole.log(a + b);\n`
        },
        testCases: [
            { input: '12 8', expectedOutput: '20', isHidden: false, explanation: '12 + 8 = 20' },
            { input: '-5 15', expectedOutput: '10', isHidden: false, explanation: 'Handles negative + positive sum' },
            { input: '100000 250000', expectedOutput: '350000', isHidden: true, explanation: 'Larger positive integers' },
            { input: '0 0', expectedOutput: '0', isHidden: true, explanation: 'Zero edge case' }
        ]
    },
    {
        id: 'reverse_string',
        label: 'Reverse a String',
        title: 'Reverse a String',
        text: 'Given a single-line string S from standard input, print the string reversed.',
        inputFormat: 'A single line containing string S.',
        outputFormat: 'The reversed string.',
        constraints: '1 <= length(S) <= 10^5',
        example: 'Input:\nethnotech\n\nOutput:\nhcetonhte',
        explanation: 'Reverse the string in O(N) time using slicing or split/reverse/join.',
        starterCodes: {
            python: `s = input().strip()\n# Print the reversed string\n`,
            javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n// Log the reversed string\n`
        },
        solutionCodes: {
            python: `s = input().strip()\nprint(s[::-1])\n`,
            javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\nconsole.log(s.split('').reverse().join(''));\n`
        },
        testCases: [
            { input: 'ethnotech', expectedOutput: 'hcetonhte', isHidden: false, explanation: 'Standard lowercase word' },
            { input: 'coding', expectedOutput: 'gnidoc', isHidden: false, explanation: 'Simple 6-letter string' },
            { input: 'racecar', expectedOutput: 'racecar', isHidden: true, explanation: 'Palindrome stays unchanged' },
            { input: 'HelloWorld123', expectedOutput: '321dlroWolleH', isHidden: true, explanation: 'Mixed alphanumeric case' }
        ]
    },
    {
        id: 'check_prime',
        label: 'Check Prime Number',
        title: 'Check Prime Number',
        text: 'Read a positive integer N from standard input. Print "YES" if N is a prime number, otherwise print "NO".',
        inputFormat: 'A single integer N.',
        outputFormat: 'Print YES if prime, otherwise NO.',
        constraints: '1 <= N <= 10^9',
        example: 'Input:\n7\n\nOutput:\nYES\n\nInput:\n12\n\nOutput:\nNO',
        explanation: 'Numbers <= 1 are not prime. Check divisibility up to sqrt(N) in O(sqrt(N)) time.',
        starterCodes: {
            python: `n = int(input().strip())\n# Print YES if n is prime, else NO\n`,
            javascript: `const fs = require('fs');\nconst n = parseInt(fs.readFileSync(0, 'utf8').trim(), 10);\n// Log YES if n is prime, else NO\n`
        },
        solutionCodes: {
            python: `n = int(input().strip())\nif n < 2:\n    print("NO")\nelse:\n    is_p = True\n    i = 2\n    while i * i <= n:\n        if n % i == 0:\n            is_p = False\n            break\n        i += 1\n    print("YES" if is_p else "NO")\n`,
            javascript: `const fs = require('fs');\nconst n = parseInt(fs.readFileSync(0, 'utf8').trim(), 10);\nif (n < 2) { console.log('NO'); } else {\n    let ok = true;\n    for (let i = 2; i * i <= n; i++) { if (n % i === 0) { ok = false; break; } }\n    console.log(ok ? 'YES' : 'NO');\n}\n`
        },
        testCases: [
            { input: '7', expectedOutput: 'YES', isHidden: false, explanation: '7 is prime' },
            { input: '12', expectedOutput: 'NO', isHidden: false, explanation: '12 is divisible by 2 and 3' },
            { input: '1', expectedOutput: 'NO', isHidden: true, explanation: '1 is neither prime nor composite' },
            { input: '97', expectedOutput: 'YES', isHidden: true, explanation: 'Largest 2-digit prime' }
        ]
    },
    {
        id: 'array_max',
        label: 'Find Maximum in Array',
        title: 'Find Maximum in Array',
        text: 'Read an integer N followed by N space-separated integers. Print the maximum element in the array.',
        inputFormat: 'Line 1: Integer N\nLine 2: N space-separated integers',
        outputFormat: 'A single integer representing the maximum element.',
        constraints: '1 <= N <= 10^5, -10^9 <= arr[i] <= 10^9',
        example: 'Input:\n5\n3 9 2 14 6\n\nOutput:\n14',
        explanation: 'Initialize maxVal to the first element and scan the array in O(N) time.',
        starterCodes: {
            python: `import sys\nnums = list(map(int, sys.stdin.read().split()))\nn = nums[0]\narr = nums[1:n+1]\n# Print the maximum element\n`,
            javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst n = nums[0];\nconst arr = nums.slice(1, n + 1);\n// Log the maximum element\n`
        },
        solutionCodes: {
            python: `import sys\nnums = list(map(int, sys.stdin.read().split()))\nn = nums[0]\narr = nums[1:n+1]\nprint(max(arr))\n`,
            javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst n = nums[0];\nconst arr = nums.slice(1, n + 1);\nlet mx = arr[0];\nfor (let i = 1; i < arr.length; i++) if (arr[i] > mx) mx = arr[i];\nconsole.log(mx);\n`
        },
        testCases: [
            { input: '5\n3 9 2 14 6', expectedOutput: '14', isHidden: false, explanation: '14 is the largest value' },
            { input: '4\n-10 -3 -25 -7', expectedOutput: '-3', isHidden: false, explanation: 'All negative numbers test' },
            { input: '1\n42', expectedOutput: '42', isHidden: true, explanation: 'Single element array' },
            { input: '6\n100 99 101 50 101 0', expectedOutput: '101', isHidden: true, explanation: 'Duplicate max elements' }
        ]
    }
];
