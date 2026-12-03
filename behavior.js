function loadProfile() {

}

function loadNewsList() {

}

function searchForm() {

}


/* Toggle page background colors */
function loadColors() {
    let col = localStorage.getItem('backgroundCol')
    if (col != null) {
        document.body.style.backgroundColor = col
        document.body.style.color = (col === 'white') ? 'black' : 'white'
    }
}

function toggleColors() {
    let col = localStorage.getItem('backgroundCol')
    
    if (col != 'white') {
        document.body.style.backgroundColor = 'white'
        localStorage.setItem('backgroundCol', 'white')
        document.body.style.color = 'black'
    }
    else {
        document.body.style.backgroundColor = 'black'
        localStorage.setItem('backgroundCol', 'black')
        document.body.style.color = 'white'
    }

    console.log(col)
}
