import {useEffect, useState, useRef} from "react";
import "./Game.css";
import loadingGif from "../../assets/loading.gif";
import Button from 'react-bootstrap/Button';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Image from 'react-bootstrap/Image';
import Row from 'react-bootstrap/Row';
import Form from 'react-bootstrap/Form';



function Game(){
    const storedUsername = localStorage.getItem("username");
    const storedPassword = localStorage.getItem("password");

    if (!storedUsername || !storedPassword){ 
        window.location.href="/registration";
    }

    const [totalPages, setTotalPages] = useState(null);

   
    const [uidBlacklist, setUidBlacklist] = useState([]); 

    const [page, setPage] = useState(null); 

    const [pageBlacklist, setPageBlacklist] = useState([]) 
    const [civilianOnRight, setcivilianOnRight] = useState(null);
    const [images, setImages] = useState(null);
    const [gameStarted, setGameStarted] = useState(false);
    const [score, setScore] = useState(0);


    async function fbi(){

        async function preflight(){
            try{
                const url = "https://api.fbi.gov/wanted/v1/list";
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`Response status: ${response.status}`);
                }
                const result = await response.json();

                let entriesPerPage = result.items.length
                let entries = result.total; 
                let availablePages = Math.ceil(entries / entriesPerPage)
                setTotalPages(availablePages); 
        
                return availablePages 
            }
            catch (error){
                console.error(error.message);
            }
        }

        async function getData(parameter = "no arguments") {

            
            let availablePages = totalPages;

            if (!totalPages){
                availablePages = await preflight();
            }
            
            function selectPage(){
                while (true){
                    let randomPage = Math.floor(Math.random() * availablePages) + 1;
                    if (!pageBlacklist.includes(randomPage)){
                        let currentPage = randomPage;
                        setPage(currentPage);
                        setPageBlacklist(previousPages => [...previousPages, currentPage]);
                        return currentPage; 
                    }
                }
            }

            let currentPage = page;
            if (!page || parameter != "no arguments"){
                currentPage = selectPage();
            }

            const url = `https://api.fbi.gov/wanted/v1/list?page=${currentPage}`;

            try{
                let response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`Response status: ${response.status}`);
                }

                let result = await response.json();

                function selectFbi(){

                    const matches = result.items.filter((object) => {
                        return !uidBlacklist.includes(object.uid) && object.aliases //returns a new array with all objects that matches these two condition
                    });

                    if (matches.length == 0){
                        let selectedFbi = getData("generate a new page")
                        return selectedFbi;
                    }

                    let randomIndex = Math.floor(Math.random() * matches.length);
                    let selectedFbi = matches[randomIndex];

                    setUidBlacklist(previousUids => [...previousUids, selectedFbi.uid])
                    return selectedFbi;
                }

                let selectedFbi = selectFbi();
                return selectedFbi;
            }
            catch (error) {
                console.error(error.message);
            }
        }

        let selectedFbi = getData();
        return selectedFbi;
    }


    async function civilian() {

        async function getData(){
            try{
                const url = "https://randomuser.me/api";
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`Response status: ${response.status}`);
                }
                let data = await response.json();
                let selectedCivilian = data.results[0];
                return selectedCivilian;
            
            }
            catch (error){
                console.log(`Civilian fetch failed: ${error}`);
            }
        } 
        let selectedCivilian = await getData()
        return selectedCivilian;

    }

    
    function preloadImage(src){

        //const img = new Image(); returned error because it thought i was referring the bootstrap Image component so i used new window.Image() instead
        const img = new window.Image();
        

        return new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;

            img.src = src; //putting this inside the promise instead of after const img to prevent the promise from missing the onload event because the source might load before the promise is created
            //I was worried that the image might be resolved as loaded before i add the image source but i verified that an image doesn't count as loaded without a src value //https://www.w3schools.com/jsref/tryit.asp?filename=tryjsref_img_onload
        });

    }

    async function loadImages(fbi, civilian){

        try{
            await Promise.all(
                [preloadImage(fbi), preloadImage(civilian)]
            )

            //i don't need to use .then because im using await so errors will be caught by catch statement and everything i write after the await promise applies to a resolved scenario
            setImages([fbi, civilian]);


        }
        catch (error){
            console.log(`loading images failed: ${error}`);
            setImages([null, null]);  
            run();
        }

    }
    
    

    async function run(){

        setGameStarted(true);
        setImages(null);

        let selectedFbi = await fbi();
        let selectedCivilian = await civilian();
        setcivilianOnRight(Math.random() < 0.5);

        let fbiImage = selectedFbi.images[0].thumb
        let civilianImage = selectedCivilian.picture.large
        loadImages(fbiImage, civilianImage)
    }



    function submitChoice(event){
        event.preventDefault();

        const choice = event.nativeEvent.submitter.value;  // Using event.nativeEvent.submitter.value; instead of event.target.choice.value; because I'm using buttons instead of radio buttons

        if (choice == "option 1" && civilianOnRight == true){
            console.log("correct");
            setScore(prevScore => prevScore + 1);
        }
        else if (choice == "option 2" && civilianOnRight == false){
            console.log("correct");
            setScore(prevScore => prevScore + 1);
        }
        else{
            console.log("incorrect");
            setScore(prevScore => Math.max(0, prevScore - 1));
        }
        run()

    }

    return(
        <>

            <div className='buttonContainer'>
                {!gameStarted &&(
                    <div> 
                        <h2 className="mb-5">Guess which of the two people are in the FBI most wanted list</h2> {/*mb-<value> is bootstrap classes to set margin-bottom values*/}
                        <Button className="d-flex mx-auto" variant="primary" size="lg" onClick={() => run()}>Start Game</Button> {/*https://react-bootstrap.netlify.app/docs/components/buttons like tailwind the element needs to be block or flex for centering with mx-auto: d-flex or d-block*/}
                    </div>
                )}
            </div> <br />
           

            {images ? (
                
                
                <div>
                    <h1>Guess who is on the FBI most wanted list</h1>
                    <h3>Current Score: {score}</h3>

                    {/* https://react-bootstrap.netlify.app/docs/forms/overview/ */}

                    <Form onSubmit={submitChoice} className="text-center mb-5 mt-5">
                        
                        <Button type="submit" variant="primary" name="choice" value="option 1" className="me-5">
                            Person on the left
                        </Button>

                        <Button type="submit" variant="primary" name="choice" value="option 2">
                            Person on the right
                        </Button>
                        
                    </Form>
                    
        
                    {civilianOnRight ? (
                        <>

                            <Container>
                                <Row className="justify-content-center">
                                    <Col xs={6} md={4}>
                                        <Image className="person" src={images[0]} alt="Image not available"></Image>
                                    </Col>

                                    <Col xs={6} md={4}>
                                        <Image className="person" src={images[1]} alt="Image not available"></Image>
                                    </Col>
                                </Row>
                            </Container>


                        </>
                    ) : (
                        <>

                            <Container>
                                <Row className="justify-content-center">
                                    <Col xs={6} md={4}>
                                        <Image className="person" src={images[1]} alt="Image not available, click next images"></Image>
                                    </Col>

                                    <Col xs={6} md={4}>
                                        <Image className="person" src={images[0]} alt="Image not available, click next images"></Image>
                                    </Col>
                                </Row>
                            </Container>


                        </>
                    )}


                </div>
            ):(gameStarted &&(
                <Container>
                    <h1 className="mb-5">Loading Images (It can take a while)</h1>
                    <Row className="justify-content-center"> {/*justify-content-center centers the image */}
                        <Col xs={6} md={4}>
                            <Image src={loadingGif} alt="loading" fluid></Image> {/*Fluid adjusts the size otherwise image would have been massive */}
                            
                        </Col>
                    </Row>
                </Container>
            
            ))}
        </>
    )
}

export default Game;
