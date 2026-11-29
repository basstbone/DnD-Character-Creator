document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('savedCharacters');
    const status = document.getElementById('characterStatus');
    function element(tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
    }
    function button(text, action) {
        const node = element('button', text);
        node.type = 'button';
        node.addEventListener('click', action);
        return node;
    }
    function render() {
        container.replaceChildren();
        try {
            const records = CharacterStorage.list();
            if (!records.length) container.append(element('p', 'No saved characters yet.'));
            for (const character of records) {
                const card = document.createElement('article');
                card.className = 'saved-character';
                card.append(element('h3', character.name), element('p', `Level ${character.level} ${character.species} ${character.className} | ${character.backgroundName}`));
                const details = document.createElement('details');
                details.append(element('summary', 'View character'));
                details.append(element('p', `HP: ${character.hp} | Proficiency: +${character.proficiencyBonus}`));
                const grid = document.createElement('div');
                grid.className = 'random-score-grid';
                for (const [ability, score] of Object.entries(character.scores)) {
                    const mod = Math.floor((score - 10) / 2);
                    grid.append(element('p', `${ability}: ${score} (${mod >= 0 ? '+' : ''}${mod})`));
                }
                details.append(grid, element('p', 'Origin feat: ' + (character.background?.originFeat || 'Not recorded')), element('p', 'Alignment: ' + (character.alignment || 'Not selected')), element('p', 'Description: ' + (character.description || 'None')));
                const edit = document.createElement('form');
                edit.hidden = true;
                const fields = {};
                for (const [key, label] of [['name','Name'], ['alignment','Alignment'], ['description','Description']]) {
                    const wrapper = element('label', label);
                    const input = document.createElement(key === 'description' ? 'textarea' : 'input');
                    input.value = character[key] || '';
                    if (key === 'name') input.required = true;
                    wrapper.append(input);
                    edit.append(wrapper);
                    fields[key] = input;
                }
                const submit = element('button', 'Save Changes');
                submit.type = 'submit';
                edit.append(submit, button('Cancel', () => { edit.hidden = true; }));
                edit.addEventListener('submit', event => {
                    event.preventDefault();
                    if (!fields.name.value.trim()) return;
                    try {
                        CharacterStorage.update(character.id, {name: fields.name.value.trim(), alignment: fields.alignment.value.trim(), description: fields.description.value.trim()});
                        status.textContent = 'Character updated.';
                        render();
                    } catch (error) { status.textContent = error.message; }
                });
                card.append(details, button('Edit Details', () => { edit.hidden = !edit.hidden; }), button('Delete', () => {
                    if (!confirm('Delete ' + character.name + '?')) return;
                    try { CharacterStorage.remove(character.id); status.textContent = 'Character deleted.'; render(); }
                    catch (error) { status.textContent = error.message; }
                }), edit);
                container.append(card);
            }
        } catch (error) { status.textContent = 'Could not load characters: ' + error.message; }
    }
    render();
    window.addEventListener('storage', render);
});
