





# How to create interactive terminal like website with JavaScript?

## In this beginer friendly tutorial we will explore the basics of how to use jQuery Terminal library to implement a simple web based terminal application.

![Jakub T. Jankiewicz](https://i.imgur.com/FaLqhRX.jpeg)

[Jakub T. Jankiewicz](https://jcubic.medium.com/?source=post_page---byline--888bb0972288---------------------------------------)

Follow

12 min read

·

Dec 15, 2019

313







You can create a static website or portfolio, that looks like a terminal. But it’s much better if someone that visits the web page, can actually type some commands and get the output like in a real-styled terminal. You can call it Fake Terminal because it will not give you what a real shell-like SSH gives you (unless you decide that you want that and explicitly code it). It will give you a website in a terminal style, but you will need to write each command yourself. It’s fun and not that hard. You can even create an interactive game where users will input their commands and interact with the game like in a real terminal in browser.

Those real terminals, that I’ve mentioned, are usually used on GNU/Linux systems or Mac OSX but also Windows users can use PowerShell, **cmd.exec**, or on Windows 10 WSL console (Windows Subsystem for Linux) which is just Linux on Windows. It’s the most used tool for any system administrator or more advanced user and in the article, I will show you how to embed a JavaScript terminal into a website.

Creating such a styled console website or fake terminal website is easier if you have a library that will give you the look and feel of the real terminal emulator, with a nice API to create commands, so you don’t need to create it from scratch. We will use the [JavaScript Terminal library: jQuery Terminal](https://terminal.jcubic.pl/), which gives a simple, but powerful API to create interactive terminals on any website. The library doesn’t use any HTML5 features and uses ES5 so it will work on any Browser even in IE11.

This article will show you, how to make a simple web-based, interactive terminal website with JavaScript, a bit of HTML, and almost no CSS.

# **Creating your first web-based terminal**

First, you need to create a basic HTML page where you’ll include all dependencies:

```
<!DOCTYPE html>
<html>
<head>
<script src="https://cdn.jsdelivr.net/npm/jquery"></script>
<script src="https://cdn.jsdelivr.net/npm/jquery.terminal/js/jquery.terminal.min.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/jquery.terminal/css/jquery.terminal.min.css"/>
</head>
<body>
</body>
</html>
```

Then in the body tag, you can create your first terminal with the first command:

```
<script>
$('body').terminal({
    hello: function(what) {
        this.echo('Hello, ' + what +
                  '. Wellcome to this terminal.');
    }
}, {
    greetings: 'My First Web Terminal'
});
</script>
```

And this is a basic HTML template that you can use for a web-based terminal-like input.

The output, if you type “hello Medium”, looks like this:

![Basic Terminal Website Screen with basic commands](https://i.imgur.com/f6vGkQt.png)

Simple Interactive Terminal Style Website

See [Live Demo](https://codepen.io/jcubic/pen/QWmbZOY?editors=0010).

# Sorry, but terminal said that you use invalid selector!

If you will get an error that the body is not a valid selector from the library. It means that you need to put your script inside the <body> tag. This is because the browser parses HTML while it read it and if your script is inside <head> tag your body is not defined yet.

```
<!-- rest of the HTML: from first code example -->
<body>
<script>
$('body').terminal({
    hello: function(what) {
        this.echo('Hello, ' + what +
                  '. Wellcome to this terminal.');
    }
}, {
    greetings: 'My First Web Terminal'
});
</script>
</body>
</html>
```

or you can use jQuery ready event, that runs your code when DOM ([Document object model](https://en.wikipedia.org/wiki/Document_Object_Model)) is ready (your HTML is fully loaded).

```
<script>
$(function() {
    $('body').terminal({
        hello: function(what) {
            this.echo('Hello, ' + what +
                      '. Wellcome to this terminal.');
        }
    }, {
        greetings: 'My First Web Terminal'
    });
});
</script>
```

The same if you want to create a terminal on a div instead of a body and have an error. It means that the element doesn’t exist yet. Try adding a ready event like the above code or add a script tag before closing <**/body>**.

# Displaying images on the Terminal

Another example of a command you can add to your terminal-themed website is to display an image. The following code will add the command “cat”, which will display an image of a kitten.

```
$('body').terminal({
    cat: function() {
        this.echo($('<img src="https://placekitten.com/408/287">'));
    }
});
```

> **NOTE:** the place kitten service is temporary down so to test this you should use different images like [lorem Picsum](https://picsum.photos/) (I didn’t updated the code becase it doesn’t have specific images of cats).

You can also add arguments to the commands. You can add two arguments that will make the specific size of the image (that will, in turn, create a different image, this is how placekitten.com works).

```
$('body').terminal({
    cat: function(width, height) {
        const img = $('<img src="https://placekitten.com/' +
                      width + '/' + height + '">');
        this.echo(img);
    }
});
```

This will give you this output if you type the command “cat” with a specific size:

![Basic web based terminal with example command](https://i.imgur.com/AVp5DcR.png)

The terminal that shows the image of a cat

See [Live Demo](https://codepen.io/jcubic/pen/dymogJR?editors=0010).

**Note**: make notice that there is jQuery $() call wrapper, you can’t echo just HTML text but you can echo jQuery object. This limitation is because of security reasons. You can also use, as a second argument to echo, the options object with {raw: true}.

```
$('body').terminal({
    cat: function(width, height) {
        this.echo('<img src="https://placekitten.com/' +
                  width + '/' + height + '">', {raw: true});
    }
});
```

# JavaScript Terminal with asynchronous commands

Some commands are asynchronous and take a while to calculate. Loading of the image is not instant, especially on slow networks. So you can pause the terminal while the command is processing async requests.

```
$('body').terminal({
    cat: function(width, height) {
        const img = $('<img src="https://placekitten.com/' +
                      width + '/' + height + '">');
        img.on('load', this.resume);
        this.pause();
        this.echo(img);
    }
}, {
    greetings: 'My First JavaScript Terminal\n'
});
```

Another option is to return a promise from the function:

```
function get_image(url) {
    return new Promise(function(resolve, reject) {
        const img = $('<img src="' + url + '"/>');
        img.on('load', () => resolve(img));
        img.on('error', reject);
    });
}
$('body').terminal({
    cat: function(width, height) {
        return get_image('https://placekitten.com/' + width +
                         '/' + height);
    },
    dog: function(width, height) {
        return get_image('https://placedog.net/' + width +
                         '/' + height);
    }
}, {
    greetings: 'My First JavaScript Terminal\n'
});
```

And you don’t need to echo anything, the terminal will handle the promise.

**NOTE:** From version 2.34.0 the images pause the terminal by default so you no longer need that get_image function. I’ve kept it just as a reference for using promises.

See [Live Demo](https://codepen.io/jcubic/pen/KKopGZL?editors=0010).

Because of this feature, you can use fetch and get an output of the AJAX call:

```
$('body').terminal({
    cat: function(width, height) {
        return $('<img src="https://placekitten.com/' +
                 width + '/' + height + '">');
    },
    title: function() {
        return fetch('https://terminal.jcubic.pl')
            .then(r => r.text())
            .then(html => html.match(/<title>([^>]+)<\/title>/)[1]);
    }
}, {
    greetings: 'My First JavaScript Terminal\n'
});
```

This command will display the library’s home page title. As you can see cat command is also changed it doesn’t echo the image only return it from the function. Returning value from a function works the same as an echo.

See [Live Demo](https://codepen.io/jcubic/pen/wvmaQvZ?editors=0010).

You can create your own Backend service in any language you want (e.g. Python with Django/Flask, Ruby and Ruby on Rails, PHP with any framework like Laravel, Symfony, CodeIgniter, or C# and dot Net or ASP.Net).

# Terminal with backend using JSON-RPC service

With jQuery Terminal, you can also create a backend quickly if you create a [JSON-RPC ](https://en.wikipedia.org/wiki/JSON-RPC)service. Here is the list (not complete) of [JSON-RPC implementations](https://github.com/jcubic/json-rpc-list).

If you have a backend created, all you have to do is to add a URL to the backend service.

```
$('body').terminal("service.py", {
    greetings: 'My First JavaScript Terminal\n'
});
```

# Display of ASCII art as greetings

If you want nice-looking ASCII Art as your welcome message you can use the figlet.js library to see [this CodePen demo](https://codepen.io/jcubic/pen/VwvEvmN?editors=0010). If you generate ASCII art in different ways, like using a figlet Linux command or using [an online tool](http://patorjk.com/software/taag/#p=display&f=Standard&t=My Terminal), or if you will get some other ASCII art, note that to use it in a JavaScript file you will need to escape quotes and backslashes. Another option is to use a template tag that allows putting any text.

```
<template id="greetings">
 _______  _______  ______    __   __  ___   __    _  _______  ___     
|       ||       ||    _ |  |  |_|  ||   | |  |  | ||   _   ||   |    
|_     _||    ___||   | ||  |       ||   | |   |_| ||  |_|  ||   |    
  |   |  |   |___ |   |_||_ |       ||   | |       ||       ||   |    
  |   |  |    ___||    __  ||       ||   | |  _    ||       ||   |___ 
  |   |  |   |___ |   |  | || ||_|| ||   | | | |   ||   _   ||       |
  |___|  |_______||___|  |_||_|   |_||___| |_|  |__||__| |__||_______|
</template>
<script>
$('body').terminal("service.py", {
    greetings: greetings.innerHTML
});
</script>
```

**NOTE:** If you define a tag with an id attribute it’s defined in JavaScript as a global variable.

## Get Jakub T. Jankiewicz’s stories in your inbox

Join Medium for free to get updates from this writer.

Subscribe

If you want to create responsive ASCII art you can prepare different versions of the ASCII art that will fit into a different number of characters per line and use code like this:

```
term.echo(function() {
   if (this.cols() > 100) { 
      return bigText();
   } else {
      return smallerText();
   }
});
```

You can also use the [filget.js library](https://www.npmjs.com/package/figlet) with a wrapping option inside the function.

# Parsing commands like on Unix terminal

If you want to have the same commands as in GNU/Linux or MacOSX terminal emulator, where you can add optional arguments and options, you can use a function that will parse options and return a nice object. The following code will show you how to do that.

```
$('body').terminal({
    title: function(...args) {
        const options = $.terminal.parse_options(args);
        return fetch(options.url || 'https://terminal.jcubic.pl')
            .then(r => r.text())
            .then(html => html.match(/<title>([^>]+)<\/title>/)[1]);
    }
}, {
    checkArity: false,
    greetings: 'My First JavaScript Terminal\n'
});
```

**checkArity** option is important. Without this option terminal will throw an error when the function has any number of arguments larger than zero (this is how ES6 variable arguments works, tree dots, terminal think that the function accepts 0 arguments).

The output of this command looks like this:

![Example Terminal Website written in JavaScript](https://i.imgur.com/k35UGpg.png)

An interactive Terminal session with a few commands using jQuery Terminal.

See [Live Demo](https://codepen.io/jcubic/pen/oNqXQgE?editors=0010).

Of course, you don’t need to parse options if you have just one optional argument. In this case, you can just use one argument URL:

```
$('body').terminal({
    title: function(url) {
        return fetch(url || 'https://terminal.jcubic.pl')
            .then(r => r.text())
            .then(html => html.match(/<title>([^>]+)<\/title>/)[1]);
    }
}, {
    checkArity: false,
    greetings: 'My First JavaScript Terminal\n'
});
```

But parsing options are useful if you need more complex commands. You can use long options in [GNU](https://en.wikipedia.org/wiki/GNU) style, like in the previous example, but also short options like **-u** will be accessible in **options.u** variable. You can read more about parsing commands and options on this [wiki page](https://github.com/jcubic/jquery.terminal/wiki/Parsing-commands). Adding options make commands work more like real command-line applications, so it becomes less and less like a fake terminal.

One more feature that you want to add is tab completion. If you set up the terminal like this (there are other options that you can find in the documentation) all you need is one option **completion: true**.

```
$('body').terminal({
    title: function(...args) {
        const options = $.terminal.parse_options(args);
        return fetch(options.url || 'https://terminal.jcubic.pl')
            .then(r => r.text())
            .then(html => html.match(/<title>([^>]+)<\/title>/)[1]);
    }
}, {
    checkArity: false,
    completion: true,
    greetings: 'My First JavaScript Terminal\n'
});
```

Now when you type “t” and press the tab key on your keyboard, it will complete the command “title”, so you don’t need to type the whole command by hand.

You probably also want some “help” command that will list available commands.

See [Live Demo](https://codepen.io/jcubic/pen/NWYqEPQ?editors=0010).

# Making font bigger

By default the font of the terminal is 14 pixels, you can make it larger with a bit of CSS.

```
<style>
:root {
   --size: 1.4;
}
</style>
```

**:root** means the whole document, and size is a CSS custom property also called CSS variable. jQuery Terminal allows you to also change some other things like color, background, cursor animation, or add a glow effect. More about Styling (including how to make font size better fit different screen sizes) on a [Wiki](https://github.com/jcubic/jquery.terminal/wiki/CSS-Style).

# What next when creating your own Terminal theme website

And this is it. With this as a base, you should be able to write a simple HTML Terminal of your own.

Features of the jQuery Terminal library not discussed in this article include:

- [Formatting and Syntax Highlighting](https://github.com/jcubic/jquery.terminal/wiki/Formatting-and-Syntax-Highlighting).
- [Changing and making dynamic prompts](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#prompt).
- [Masking passwords](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#masking-password).
- [Authentication](https://github.com/jcubic/jquery.terminal/wiki/Authentication).
- Combining commands with Pipe operator like in Unix terminal. [See Demo](https://codepen.io/jcubic/pen/vYLvvXx?editors=0110).
- [Keyboard shortcuts](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#key-shortcuts) (list of build-in you can find [here](https://terminal.jcubic.pl/api_reference.php#shortcuts)).
- [Reading text from users](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#reading-text-from-user).
- Handling Emoji (if the system doesn’t do that out of the box like Windows10), see [Demo](https://codepen.io/jcubic/pen/qPVMPg?editors=0010).
- [ASCII forms elements](https://github.com/jcubic/jquery.terminal/wiki/Forms).
- [Animations](https://github.com/jcubic/jquery.terminal/wiki/Animation) and [Typing Animations](https://github.com/jcubic/jquery.terminal/wiki/Typing-Animation).
- [Executing commands from JavaScript](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#executing-commands-from-javascript).
- [Invoking commands and terminal methods from Server](https://github.com/jcubic/jquery.terminal/wiki/Invoking-Commands-and-terminal-methods-from-Server).
- [Updating lines](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started#updating-lines).
- Saving state in URL hash and executing saved commands. See command **record start** on [library 404 Error page](https://terminal.jcubic.pl/404).

You can also take a look at the big list of creative examples and websites or single web pages that use the library in the [Examples Page](https://terminal.jcubic.pl/examples.php). That includes for example animations or a [404 page](https://terminal.jcubic.pl/examples.php#404) (mentioned above) that gives commands that you can explore (like Wikipedia articles or Jargon File: also known as Hacker Dictionary, when in printed form, or as hackers would say dead tree version). 404 error page also has a [chat](https://terminal.jcubic.pl/404#[[0,1,"chat"]]) and some text-based games. You can also check [CodePen collection with all demos](https://codepen.io/collection/LPjoaW).

To see more information, that was not covered in this article, check the [Getting Started Guide](https://github.com/jcubic/jquery.terminal/wiki/Getting-Started), and more advanced stuff in [Advanced jQuery Terminal Tutorial](https://github.com/jcubic/jquery.terminal/wiki/Advanced-jQuery-Terminal-Tutorial) and in the tutorial on [How to Create an Interactive Terminal Portfolio](https://www.freecodecamp.org/news/how-to-create-interactive-terminal-based-portfolio/).

Press enter or click to view image in full size

![img](https://i.imgur.com/fdqlniw.png)

Example session from the Terminal Portfolio

And at the end, I want to show you a demo, that gives you a vintage-looking console, like the old CRT displays from the beginning of computers. You can use it as a base for a retro terminal website.

Press enter or click to view image in full size

![Vintage Looking Web based Terminal](https://i.imgur.com/esJWlKj.png)

You can find the code in this [CodPen Demo](https://codepen.io/jcubic/pen/BwBYOZ). You can also create the terminal in the window, it doesn’t need to be full screen.

# Gaiman Programming language

When I was working on one paid gig I’ve come up with a kind of engine that was driven by a JSON file. It was a kind of interactive game or very poor text adventure game. I’ve asked the person for whom I created this project if I can publish the game so others can use it. It was very cool. Later I came up with something even better. My own programming language that compiles into JavaScript. The project is in Beta version and I still need to work on the playground and documentation. You can check it out. Here is [Gaiman’s GitHub repo](https://github.com/jcubic/gaiman). If you want to create a complex project with user interaction, it may be easier to do this with Gaiman, since it simplifies things. The same code in JavaScript will be much more complex.

# Paid Support

jQuery Terminal is Open Source, but I also give [paid support](https://support.jcubic.pl/) if you have problems creating a Terminal website yourself. If you have a problem with the code you will pay only if the fix takes more than 15min of my time. The reason for paid support is to write the whole code for you, which may take more than an hour.

# Conclusion

If you want to create a terminal emulator for any website that can be accessed in a web browser, then jQuery Terminal Emulator is a great JavaScript library for this purpose. It gives your website a design that looks like a real terminal. You can even customize the colors of the output website with a little bit of CSS. The API is simple if you want just basic things, but it’s pretty big and allows for a great amount of flexibility. You should not worry that it uses jQuery as a base library. The reason why it was created with jQuery is that it’s a pretty old project (but it’s still actively maintained). Because of using jQuery, this web terminal library can be much smaller than if it were written in Vanilla JavaScript.

Using jQuery Terminal you can easily create a nice looking website that will look like a terminal in the browser, an example can be a resume, portfolio, or an interactive game that will give terminal-like input on a website. You can create a pretty advanced terminal application in JavaScript, just look at examples that will give you a lot of ideas for your next super cool-looking terminal-like application.

If you like this you can follow me on Twitter: [@jcubic](https://twitter.com/jcubic) and on [LinkedIn](https://www.linkedin.com/in/jakubjankiewicz/) you can also check my [home page](https://jakub.jankiewicz.org/) (which also has an interactive terminal, it includes a chat command).