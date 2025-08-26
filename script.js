let inputFieldCount = 0;
let outputFieldCount = 0;

// In-memory storage for session persistence
let formState = {
    className: 'MySignature',
    description: 'Describe your signature\'s function. \n\nFeel free to add additional details! Docstring\'s make it into the generated prompt.',
    inputFields: [{ name: 'input', type: 'str', description: 'Additional field info not explained by its name and type.' }],
    outputFields: [{ name: 'output', type: 'str', description: '' }]
};

const commonTypes = [
    'str', 'int', 'float', 'bool',
    'List[str]', 'List[int]', 'List[float]',
    'Literal[]',
    'Optional[str]', 'Optional[int]',
    'Dict[str, str]', 'Dict[str, Any]'
];

function createTypeInput(value = 'str') {
    const div = document.createElement('div');
    div.className = 'type-input-group';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'str';
    input.value = value;
    input.onchange = () => { updateCode(); saveFormState(); };
    input.oninput = (e) => {
        showTypeSuggestions(e.target);
        updateCode();
        saveFormState();
    };
    input.onblur = () => setTimeout(() => hideTypeSuggestions(input), 150);
    
    const suggestions = document.createElement('div');
    suggestions.className = 'type-suggestions';
    
    div.appendChild(input);
    div.appendChild(suggestions);
    
    return div;
}

function showTypeSuggestions(input) {
    const suggestions = input.parentNode.querySelector('.type-suggestions');
    const query = input.value.toLowerCase();
    
    const filteredTypes = commonTypes.filter(type => 
        type.toLowerCase().includes(query) || query === ''
    );
    
    if (filteredTypes.length > 0 && query !== input.value) {
        suggestions.innerHTML = '';
        filteredTypes.forEach(type => {
            const div = document.createElement('div');
            div.className = 'type-suggestion';
            div.textContent = type;
            div.onclick = () => {
                input.value = type;
                suggestions.style.display = 'none';
                updateCode();
            };
            suggestions.appendChild(div);
        });
        suggestions.style.display = 'block';
    } else {
        suggestions.style.display = 'none';
    }
}

function hideTypeSuggestions(input) {
    const suggestions = input.parentNode.querySelector('.type-suggestions');
    suggestions.style.display = 'none';
}

function addInputField() {
    const container = document.getElementById('inputFields');
    const fieldDiv = document.createElement('div');
    fieldDiv.className = 'field-item';
    fieldDiv.id = `input-${inputFieldCount}`;
    
    fieldDiv.innerHTML = `
        <button class="remove-field" onclick="removeField('input-${inputFieldCount}')">×</button>
        <div class="field-row">
            <div class="form-group">
                <label>Field Name</label>
                <input type="text" placeholder="field_name" onchange="updateCode(); saveFormState()" oninput="updateCode(); saveFormState()">
            </div>
            <div class="form-group">
                <label>Type</label>
                <div class="type-input-placeholder"></div>
            </div>
        </div>
        <div class="field-description">
            <div class="form-group">
                <label>Description (optional)</label>
                <input type="text" placeholder="Description of this field" onchange="updateCode(); saveFormState()" oninput="updateCode(); saveFormState()">
                <div class="small-text">Leave empty for no description parameter</div>
            </div>
        </div>
    `;
    
    container.appendChild(fieldDiv);
    
    // Replace placeholder with actual type input
    const placeholder = fieldDiv.querySelector('.type-input-placeholder');
    const typeInput = createTypeInput();
    placeholder.parentNode.replaceChild(typeInput, placeholder);
    
    inputFieldCount++;
    updateCode();
}

function addOutputField() {
    const container = document.getElementById('outputFields');
    const fieldDiv = document.createElement('div');
    fieldDiv.className = 'field-item';
    fieldDiv.id = `output-${outputFieldCount}`;
    
    fieldDiv.innerHTML = `
        <button class="remove-field" onclick="removeField('output-${outputFieldCount}')">×</button>
        <div class="field-row">
            <div class="form-group">
                <label>Field Name</label>
                <input type="text" placeholder="field_name" onchange="updateCode(); saveFormState()" oninput="updateCode(); saveFormState()">
            </div>
            <div class="form-group">
                <label>Type</label>
                <div class="type-input-placeholder"></div>
            </div>
        </div>
        <div class="field-description">
            <div class="form-group">
                <label>Description (optional)</label>
                <input type="text" placeholder="Description of this field" onchange="updateCode(); saveFormState()" oninput="updateCode(); saveFormState()">
                <div class="small-text">Leave empty for no description parameter</div>
            </div>
        </div>
    `;
    
    container.appendChild(fieldDiv);
    
    // Replace placeholder with actual type input
    const placeholder = fieldDiv.querySelector('.type-input-placeholder');
    const typeInput = createTypeInput();
    placeholder.parentNode.replaceChild(typeInput, placeholder);
    
    outputFieldCount++;
    updateCode();
}

function removeField(fieldId) {
    const field = document.getElementById(fieldId);
    field.remove();
    updateCode();
}

function getAllFieldTypes() {
    const types = [];
    document.querySelectorAll('.type-input-group input').forEach(input => {
        if (input.value.trim()) {
            types.push(input.value.trim());
        }
    });
    return types;
}

function getRequiredImports() {
    const allTypes = getAllFieldTypes();
    const imports = {
        typing: []
    };
    
    // Check for typing imports
    if (allTypes.some(type => type.includes('List['))) imports.typing.push('List');
    if (allTypes.some(type => type.includes('Literal['))) imports.typing.push('Literal');
    if (allTypes.some(type => type.includes('Optional['))) imports.typing.push('Optional');
    if (allTypes.some(type => type.includes('Dict['))) imports.typing.push('Dict');
    if (allTypes.some(type => type.includes('Any'))) imports.typing.push('Any');
    
    return imports;
}

function updateCode() {
    let code = '';
    
    // Add imports automatically based on usage
    const imports = getRequiredImports();
    
    if (imports.typing.length > 0) {
        code += `<span class="import">from</span> typing <span class="import">import</span> ${imports.typing.join(', ')}\n`;
    }
    
    code += `<span class="import">import</span> dspy\n\n`;
    
    const className = document.getElementById('className').value || 'MySignature';
    const description = document.getElementById('description').value.trim();
    
    code += `<span class="keyword">class</span> <span class="class-name">${className}</span>(dspy.Signature):\n`;
    
    // Always use multiline docstring format
    code += `    <span class="string">"""\n`;
    if (description) {
        const docLines = description.split('\n');
        docLines.forEach(line => {
            code += `    ${line}\n`;
        });
    }
    code += `    """</span>\n\n`;
    
    // Add input fields
    const inputFields = document.querySelectorAll('#inputFields .field-item');
    if (inputFields.length === 0) {
        code += `    <span class="comment"># Add input fields here</span>\n`;
    } else {
        inputFields.forEach(field => {
            const nameInput = field.querySelector('input[placeholder="field_name"]');
            const typeInput = field.querySelector('.type-input-group input');
            const descInput = field.querySelector('input[placeholder*="Description"]');
            
            const fieldName = nameInput.value || 'field_name';
            const fieldType = typeInput.value || 'str';
            const fieldDesc = descInput.value.trim();
            
            if (fieldDesc) {
                code += `    ${fieldName}: ${fieldType} = dspy.InputField(desc=<span class="string">"${fieldDesc}"</span>)\n`;
            } else {
                code += `    ${fieldName}: ${fieldType} = dspy.InputField()\n`;
            }
        });
    }
    
    // Add output fields
    const outputFields = document.querySelectorAll('#outputFields .field-item');
    if (outputFields.length === 0) {
        code += `    <span class="comment"># Add output fields here</span>\n`;
    } else {
        outputFields.forEach(field => {
            const nameInput = field.querySelector('input[placeholder="field_name"]');
            const typeInput = field.querySelector('.type-input-group input');
            const descInput = field.querySelector('input[placeholder*="Description"]');
            
            const fieldName = nameInput.value || 'field_name';
            const fieldType = typeInput.value || 'str';
            const fieldDesc = descInput.value.trim();
            
            if (fieldDesc) {
                code += `    ${fieldName}: ${fieldType} = dspy.OutputField(desc=<span class="string">"${fieldDesc}"</span>)\n`;
            } else {
                code += `    ${fieldName}: ${fieldType} = dspy.OutputField()\n`;
            }
        });
    }
    
    document.getElementById('codeOutput').innerHTML = code;
}

function saveFormState() {
    formState.className = document.getElementById('className').value;
    formState.description = document.getElementById('description').value;
    
    // Save input fields
    formState.inputFields = [];
    document.querySelectorAll('#inputFields .field-item').forEach(field => {
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        formState.inputFields.push({
            name: nameInput.value,
            type: typeInput.value,
            description: descInput.value
        });
    });
    
    // Save output fields
    formState.outputFields = [];
    document.querySelectorAll('#outputFields .field-item').forEach(field => {
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        formState.outputFields.push({
            name: nameInput.value,
            type: typeInput.value,
            description: descInput.value
        });
    });
    
    // Save to localStorage
    try {
        localStorage.setItem('dspy-signature-form-state', JSON.stringify(formState));
    } catch (e) {
        console.warn('Failed to save form state to localStorage:', e);
    }
}

function loadFormState() {
    document.getElementById('className').value = formState.className;
    document.getElementById('description').value = formState.description;
    
    // Clear existing fields
    document.getElementById('inputFields').innerHTML = '';
    document.getElementById('outputFields').innerHTML = '';
    inputFieldCount = 0;
    outputFieldCount = 0;
    
    // Load input fields
    formState.inputFields.forEach(fieldData => {
        addInputField();
        const field = document.querySelector('#inputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    // Load output fields
    formState.outputFields.forEach(fieldData => {
        addOutputField();
        const field = document.querySelector('#outputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    updateCode();
}

function resetForm() {
    // Reset to default state
    formState = {
        className: 'MySignature',
        description: 'Describe your signature\'s function. \n\nFeel free to add additional details! Docstring\'s make it into the generated prompt.',
        inputFields: [{ name: 'input', type: 'str', description: 'Additional field info not explained by its name and type.' }],
        outputFields: [{ name: 'output', type: 'str', description: '' }]
    };
    
    // Clear localStorage
    try {
        localStorage.removeItem('dspy-signature-form-state');
    } catch (e) {
        console.warn('Failed to clear localStorage:', e);
    }
    
    // Clear existing fields first
    document.getElementById('inputFields').innerHTML = '';
    document.getElementById('outputFields').innerHTML = '';
    inputFieldCount = 0;
    outputFieldCount = 0;
    
    // Set form values
    document.getElementById('className').value = formState.className;
    document.getElementById('description').value = formState.description;
    
    // Load input fields
    formState.inputFields.forEach(fieldData => {
        addInputField();
        const field = document.querySelector('#inputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    // Load output fields
    formState.outputFields.forEach(fieldData => {
        addOutputField();
        const field = document.querySelector('#outputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    updateCode();
}

function copyCode() {
    const codeElement = document.getElementById('codeOutput');
    const code = codeElement.textContent || codeElement.innerText;
    
    navigator.clipboard.writeText(code).then(() => {
        const button = document.querySelector('.copy-button');
        const originalText = button.textContent;
        button.textContent = 'Copied';
        
        setTimeout(() => {
            button.textContent = originalText;
        }, 2000);
    });
}

function loadFromLocalStorage() {
    try {
        const savedState = localStorage.getItem('dspy-signature-form-state');
        if (savedState) {
            const parsedState = JSON.parse(savedState);
            
            // Validate the parsed state has the expected structure
            if (parsedState && parsedState.className !== undefined && parsedState.inputFields && parsedState.outputFields) {
                formState = parsedState;
                return true;
            }
        }
    } catch (e) {
        console.warn('Failed to load form state from localStorage:', e);
    }
    return false;
}

function initializeForm() {
    // Try to load from localStorage first
    const loadedFromStorage = loadFromLocalStorage();
    
    if (!loadedFromStorage) {
        // Set default form state if nothing was loaded
        formState = {
            className: 'MySignature',
            description: 'Describe your signature\'s function. \n\nFeel free to add additional details! Docstring\'s make it into the generated prompt.',
            inputFields: [{ name: 'input', type: 'str', description: 'Additional field info not explained by its name and type.' }],
            outputFields: [{ name: 'output', type: 'str', description: '' }]
        };
    }
    
    // Clear and load the state
    document.getElementById('inputFields').innerHTML = '';
    document.getElementById('outputFields').innerHTML = '';
    inputFieldCount = 0;
    outputFieldCount = 0;
    
    // Set form values
    document.getElementById('className').value = formState.className;
    document.getElementById('description').value = formState.description;
    
    // Load input fields
    formState.inputFields.forEach(fieldData => {
        addInputField();
        const field = document.querySelector('#inputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    // Load output fields
    formState.outputFields.forEach(fieldData => {
        addOutputField();
        const field = document.querySelector('#outputFields .field-item:last-child');
        const nameInput = field.querySelector('input[placeholder="field_name"]');
        const typeInput = field.querySelector('.type-input-group input');
        const descInput = field.querySelector('input[placeholder*="Description"]');
        
        nameInput.value = fieldData.name;
        typeInput.value = fieldData.type;
        descInput.value = fieldData.description;
    });
    
    updateCode();
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('className').addEventListener('input', () => { updateCode(); saveFormState(); });
    document.getElementById('className').addEventListener('change', () => { updateCode(); saveFormState(); });
    document.getElementById('description').addEventListener('input', () => { updateCode(); saveFormState(); });
    document.getElementById('description').addEventListener('change', () => { updateCode(); saveFormState(); });
    
    // Initialize form with saved state or defaults
    setTimeout(initializeForm, 100);
});