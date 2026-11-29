document.addEventListener("DOMContentLoaded", async () => {
    await Promise.all([
        Open5e.attachReference("spellSelect", "spells", "spellDetails"),
        Open5e.attachReference("featSelect", "feats", "featDetails"),
        Open5e.attachReference("equipmentSelect", "equipment", "equipmentDetails")
    ]);
});
