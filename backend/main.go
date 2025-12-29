package main

import (
	"log"
	"net/http"
)

func main() {
	mux := http.NewServeMux()
	registerRoutes(mux)

	addr := ":8080"
	log.Printf("NeoSapien backend listening on %s", addr)
	if err := http.ListenAndServe(addr, corsMiddleware(mux)); err != nil {
		log.Fatal(err)
	}
}
