// Shared browser storage for both character creators.
const CharacterStorage = (() => {
    const key = 'dcc.characters.v1';
    function list() {
        const records = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(records)) throw new Error('Invalid saved character data.');
        return records;
    }
    function write(records) {
        localStorage.setItem(key, JSON.stringify(records));
    }
    function save(character) {
        const records = list();
        const record = { ...character, id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random(), savedAt: new Date().toISOString() };
        records.push(record);
        write(records);
        return record;
    }
    function update(id, changes) {
        const records = list();
        const record = records.find(item => item.id === id);
        if (!record) throw new Error('Character no longer exists.');
        Object.assign(record, { name: changes.name, alignment: changes.alignment, description: changes.description });
        write(records);
    }
    function remove(id) {
        write(list().filter(item => item.id !== id));
    }
    function addSaveButton(container, character) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Save Character';
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        button.addEventListener('click', () => {
            try {
                save(character);
                button.disabled = true;
                status.textContent = 'Character saved! Visit My Characters to view it.';
            } catch (error) {
                status.textContent = 'Could not save: ' + error.message;
            }
        });
        container.append(button, status);
    }
    return { list, save, update, remove, addSaveButton };
})();
