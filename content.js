window.portfolioContent = {
  name: 'Corbin Wamsley',
  resume: 'media/resume/Corbin Wamsley - Portfolio Resume.pdf',
  github: 'https://github.com/corbinwamz',
  linkedin: 'https://www.linkedin.com/in/corbin-wamsley/',
  learning: [
    {
      title: 'Building an agent harness for my NPU',
      description:
        'I’m building my own agent harness because I couldn’t find one that worked with OpenVINO, the runtime I use to run supported models on my NPU. ' +
        'When I send a prompt, the harness passes it to an API on my computer, and the API sends it to the model. ' +
        'The model can reply or ask to run a command. The command runs in a Linux VM, which is the sandbox. ' +
        'The harness sends the command output back to the model so it can decide whether to run another command or give me an answer.',
    },
  ],
  travelPhotos: [
    {
      src: 'media/travel/7b89c633-c883-40c1-aad3-bc7f50e3ae85.jpg',
      alt: 'A backpacker standing on snow with the sun breaking through clouds over a mountain ridge.',
    },
    {
      src: 'media/travel/ef6af999-e97c-49b9-852f-49f8ee7cd720.jpg',
      alt: 'A hiker looking out over a forested valley framed by rugged mountain peaks.',
    },
    {
      src: 'media/travel/2056fc03-d781-450a-90a7-3047f4dd7f39.jpg',
      alt: 'A backpacker sitting on a stone block and looking toward the sunlit ocean.',
    },
    {
      src: 'media/travel/2fdfab68-a9fe-44d1-8e6a-b28bf454eaf7.jpg',
      alt: 'A person sitting among tall, angular rock columns beneath a blue sky.',
    },
    {
      src: 'media/travel/eb55e945-bce5-4702-b78a-0f3a61109319.jpg',
      alt: 'A broad glacier beyond a valley of green hills and dark ridges.',
    },
    {
      src: 'media/travel/ae5220a9-64c3-4bd3-bc29-34b212a3c8ee.jpg',
      alt: 'Five people posing beside a lake with snow-streaked mountains behind them.',
    },
    {
      src: 'media/travel/dac37ff0-8829-4226-8116-daff8b94fe1d.jpg',
      alt: 'A hiker standing on a rocky overlook above a forest, with sunlight on the peaks behind him.',
    },
    {
      src: 'media/travel/663f3c1c-6fe2-4800-a0bb-c17672c00601.jpg',
      alt: 'A backpacker taking a selfie beside rows of colorful flowers.',
    },
  ],
  runman: {
    repository: 'https://github.com/neilpack/runman',
    demo: 'https://vimeo.com/1248595386',
    photos: [
      {
        src: 'media/runman/1900e60f-be12-45e6-83f9-9c43de923267.jpg',
        alt: 'A classroom selfie with hackathon participants seated behind the photographer.',
      },
    ],
  },
  shepherd: {
    photos: [
      {
        src: 'media/shepherd/7479d657-9923-47c8-80c6-683903d39125.jpg',
        alt: 'Hackathon participants taking a break on couches in an atrium.',
      },
      {
        src: 'media/shepherd/0202598a-1838-44a8-aa36-6eab09ba8539.jpg',
        alt: 'Four Shepherd teammates posing behind a row of open laptops.',
      },
      {
        src: 'media/shepherd/ca561e01-8ad9-47d9-ad8d-2e64ec9a18bc.jpg',
        alt: 'A Shepherd team selfie beside a long row of hackathon worktables.',
      },
      {
        src: 'media/shepherd/4995af3c-e4b8-4c42-b883-de1e7abe680a.jpg',
        alt: 'Three Shepherd teammates holding their award certificates.',
      },
      {
        src: 'media/shepherd/e0fe6a6c-bb78-4367-856a-97c9a9781cfd.jpg',
        alt: 'The Shepherd team smiling and giving thumbs-up behind their laptops.',
      },
    ],
  },
};
