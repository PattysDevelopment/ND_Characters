
function display(bool) {
    if (bool) {
        return $("body").show();
    }
    $("body").hide();
}

const menus = ["#characterCreator", "#characterEditor", "#exitGameMenu", "#deleteCharacterMenu", "#spawnLocation"]
function displayMenu(menu, status) {
    if (status) {
        $(`#${menu}`).fadeIn("slow");
        menus.forEach(item => {
            if (!item.includes(menu)) {
                $(item).hide();
            }
        });
        return;
    }
    $(`#${menu}`).fadeOut("slow");
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
}

function createCharacter(firstName, lastName, dateOfBirth, gender, ethnicity, department, id) {
    const initials = escapeHtml(`${firstName.charAt(0)}${lastName.charAt(0)}`);
    const name = escapeHtml(`${firstName} ${lastName}`);
    const job = department ? `<span class="charJob">${escapeHtml(department)}</span>` : "";
    $("#charactersSection").append(`
        <div id="characterRow${id}" class="characterRow">
            <button id="characterButton${id}" class="createdButton">
                <span class="avatar">${initials}</span>
                <span class="charText"><span class="charName">${name}</span>${job}</span>
            </button>
            <div class="rowActions">
                <button id="characterButtonEdit${id}" class="createdButtonEdit" title="Edit"><i class="fas fa-pen"></i></button>
                <button id="characterButtonDelete${id}" class="createdButtonDelete" title="Delete"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>`);
    $(`#characterButton${id}`).click(function() {
        displayMenu("spawnLocation", true);
        $.post(`https://${GetParentResourceName()}/setMainCharacter`, JSON.stringify({
            id: id
        }));
        return;
    });
    $(`#characterButtonEdit${id}`).click(function() {
        displayMenu("characterEditor", true);
        $("#newFirstName").val(firstName);
        $("#newLastName").val(lastName);
        $("#newDateOfBirth").val(dateOfBirth);
        $("#newGender").val(gender);
        $("#newTwtName").val(ethnicity);
        $("#newDepartment").val(department);
        characterEdited = id
        return;
    });
    $(`#characterButtonDelete${id}`).click(function() {
        displayMenu("deleteCharacterMenu", true);
        characterDeleting = id
        return;
    });
}

$("#characterCreator").submit(function() {
    $.post(`https://${GetParentResourceName()}/newCharacter`, JSON.stringify({
        firstName: $("#firstName").val(),
        lastName: $("#lastName").val(),
        dateOfBirth: $("#dateOfBirth").val(),
        gender: $("#gender").val(),
        ethnicity: $("#twtName").val(),
        department: $("#department").val()
    }));
    displayMenu("characterCreator", false);
    $("#firstName, #lastName, #dateOfBirth, #twtName").val("")
    return false;
});

$("#characterEditor").submit(function() {
    displayMenu("characterEditor", false);
    $.post(`https://${GetParentResourceName()}/editCharacter`, JSON.stringify({
        firstName: $("#newFirstName").val(),
        lastName: $("#newLastName").val(),
        dateOfBirth: $("#newDateOfBirth").val(),
        gender: $("#newGender").val(),
        ethnicity: $("#newTwtName").val(),
        department: $("#newDepartment").val(),
        id: characterEdited
    }));
    return false;
});

$("#deleteCharacterConfirm").click(function() {
    displayMenu("deleteCharacterMenu", false);
    const deletedRow = $("#characterRow" + characterDeleting);
    deletedRow.fadeOut("slow", function() {
        deletedRow.remove();
    });
    $.post(`https://${GetParentResourceName()}/delCharacter`, JSON.stringify({
        character: characterDeleting
    }));
    return;
});

$("#newCharacterButton").click(function() {
    displayMenu("characterCreator", true);
    return;
});

$("#deleteCharacterCancel").click(function() {
    displayMenu("deleteCharacterMenu", false);
    return;
});
$("#cancelCharacterCreation").click(function() {
    displayMenu("characterCreator", false);
    return;
});
$("#cancelCharacterEditing").click(function() {
    displayMenu("characterEditor", false);
    return;
});

$("#tpCancel").click(function() {
    displayMenu("spawnLocation", false);
    setTimeout(function(){
        $("#spawnMenuContainer").empty();
    }, 550);
    return;
});

$("#quitGameButton").click(function() {
    displayMenu("exitGameMenu", true);
    return;
});
$("#exitGameCancel").click(function() {
    displayMenu("exitGameMenu", false);
    return;
});
$("#exitGameConfirm").click(function() {
    $.post(`https://${GetParentResourceName()}/exitGame`);
    return;
});

$(document).on("click", ".spawnButtons", function() {
    const th = $(this)
    $.post(`https://${GetParentResourceName()}/tpToLocation`, JSON.stringify({
        x: th.data("x"),
        y: th.data("y"),
        z: th.data("z"),
        id: th.data("id")
    }));
    displayMenu("spawnLocation", false);
    setTimeout(function(){
        $("#spawnMenuContainer").empty();
    }, 550);
    return;
});
$(document).on("click", "#tpDoNot", function() {
    $.post(`https://${GetParentResourceName()}/tpDoNot`, JSON.stringify({
        id: $("#tpDoNot").data("id")
    }));
    displayMenu("spawnLocation", false);
    setTimeout(function(){
        $("#spawnMenuContainer").empty();
    }, 550);
    return;
});

window.addEventListener("message", function(event) {
    const item = event.data;

    if (item.type === "ui") {
        if (item.status) {
            $("#serverName").text(item.serverName);
            $("body").css("background-image", `url(../images/${item.background})`);
            $("#playerAmount").text(item.characterAmount);
            display(true);
        } else {
            display(false);
        }
    }

    if (item.type === "setSpawns") {
        $("#spawnMenuContainer").empty();
        setTimeout(function(){
            $("#tpDoNot").data("id", item.id);
            JSON.parse(item.spawns).forEach((location) => {
                $("#spawnMenuContainer").append(`<button class="spawnButtons" data-x="${location.coords.x}" data-y="${location.coords.y}" data-z="${location.coords.z}" data-id="${item.id}">${location.label}</button>`);
            });
        }, 10);
    }

    if (item.type === "firstSpawn") {
        $("#tpDoNot").html(`<i class="fas fa-map-pin"></i> Stay here`)
    }

    if (item.type === "givePerms") {
        $(".departments").empty();
        JSON.parse(item.deptRoles).forEach((job) => {
            $(".departments").append(`<option value="${job.name}">${job.label}</option>`);
        });
    }

    if (item.type === "aop") {
        $("#aop").text(`Area of play: ${item.aop}`);
    }

    if (item.type === "refresh") {
        $("#charactersSection").empty();
        displayMenu("characterCreator", false);
        let characters = JSON.parse(item.characters)
        Object.keys(characters).forEach((id) => {
            const char = characters[id]
            if (char) {
                createCharacter(
                    char.firstname || "",
                    char.lastname || "",
                    char.dob || "",
                    char.gender || "",
                    char.metadata.ethnicity || "",
                    char.jobInfo?.label || char.job || "",
                    char.id || "",
                );
            }
        });
        if (item.characterAmount) {
            $("#playerAmount").text(item.characterAmount);
        }
    }

    if (item.type === "logo" && item.logo) {
        $("#logo").attr("src", `../images/${item.logo}`);
    }
})
